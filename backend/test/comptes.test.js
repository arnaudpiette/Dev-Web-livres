const {
  after, before, describe, it,
} = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fermerBase, jetonDe, ouvrirBase } = require('./outils');
const { originesAutorisees, verifierReglages } = require('../config/reglages');
const Book = require('../models/Book');
const Lecture = require('../models/Lecture');
const User = require('../models/User');
const LECTURES = require('../utils/lectures-demo');
const donnees = require('../scripts/livres-de-base');

const poster = (url, corps) => request(app).post(`/api/auth/${url}`).send(corps);
const COMPTE = { email: 'Lectrice@Exemple.fr', password: 'mot-de-passe' };

before(ouvrirBase);
after(fermerBase);

describe('comptes', () => {
  it('inscrit, connecte, et ne montre jamais le mot de passe', async () => {
    const { body, text } = await poster('signup', COMPTE).expect(201);
    assert.ok(body.token && body.userId);
    assert.doesNotMatch(text, /password|\$2b/);
    await poster('login', { ...COMPTE, email: ' lectrice@exemple.fr ' }).expect(200);
    const { body: refus } = await poster('signup', COMPTE).expect(409);
    assert.match(refus.message, /existe déjà/);
  });

  it('valide la saisie et refuse les objets de requête', async () => {
    await poster('signup', { email: 'pas-une-adresse', password: 'assez-long' }).expect(400);
    await poster('signup', { email: 'b@exemple.fr', password: 'court' }).expect(400);
    await poster('signup', { email: 'b@exemple.fr', password: 'é'.repeat(40) }).expect(400);
    await poster('login', { email: { $gt: '' }, password: { $gt: '' } }).expect(400);
  });

  it('limite les échecs de connexion, avec la même réponse pour une adresse inconnue', async () => {
    const faux = await poster('login', { ...COMPTE, password: 'faux' }).expect(401);
    const inconnu = await poster('login', { email: 'personne@exemple.fr', password: 'faux' }).expect(401);
    assert.deepEqual(faux.body, inconnu.body);
    let bloque;
    for (let i = 0; i < 12 && !bloque; i += 1) {
      const r = await poster('login', { ...COMPTE, password: 'faux' });
      if (r.status === 429) bloque = r;
    }
    assert.match(bloque.body.message, /Trop de tentatives/);
  });
});

describe('compte démo', () => {
  const demo = () => poster('demo');

  it('le dit quand il n’existe pas', () => demo().expect(503));

  it('a des lectures crédibles, reste isolé, et se remet en état après un jour', async () => {
    const compte = await User.create({ email: 'demo@exemple.fr', password: 'inutilisable', demo: true });
    await Book.create(donnees.map(({ grades, ...l }) => ({ ...l, userId: 'catalogue' })));
    await poster('login', { email: 'demo@exemple.fr', password: 'inutilisable' }).expect((r) => assert.notEqual(r.status, 200));

    const { body: { token } } = await demo().expect(200);
    const appel = (methode, url) => request(app)[methode](url).set('Authorization', `Bearer ${token}`);
    const { body: depart } = await appel('get', '/api/grimoire').expect(200);
    assert.equal(depart.length, LECTURES.length);
    assert.ok(depart.filter((l) => l.etat === 'lu').every((l) => l.book.myRating && l.texte && l.date));

    // Ne touche pas au catalogue ; ses ajouts ne sont vus que par lui.
    const { book } = depart[0];
    await appel('delete', `/api/books/${book.id}`).expect(403);
    await appel('put', `/api/books/${book.id}`).send({}).expect(403);
    const prive = await appel('post', '/api/books').send({
      title: 'Essai du visiteur', author: 'x', year: 2000, genre: 'Essai',
    }).expect(201);
    const urlPrivee = `/api/books/${prive.body.id}`;
    await appel('get', urlPrivee).expect(200);
    await request(app).get(urlPrivee).expect(404);
    const autre = jetonDe('autre');
    await request(app).put(`${urlPrivee}/rating`).set('Authorization', autre).send({ rating: 1 }).expect(404);
    await request(app).put(`/api/grimoire/${prive.body.id}`).set('Authorization', autre).send({ etat: 'lu' }).expect(404);
    assert.equal((await request(app).get('/api/books?q=visiteur')).body.total, 0);
    assert.equal((await appel('get', '/api/books?q=visiteur')).body.total, 1);

    // Modifié dans la journée : gardé. Le lendemain : remis en état.
    await appel('put', `/api/grimoire/${book.id}`).send({ etat: 'lu', texte: 'graffiti' }).expect(200);
    const nonPrevu = await Book.findOne({ title: 'Germinal' });
    await appel('put', `/api/books/${nonPrevu.id}/rating`).send({ rating: 1 }).expect(200);
    await demo().expect(200);
    assert.equal(await Lecture.countDocuments({ texte: 'graffiti' }), 1);

    await User.updateOne({ _id: compte.id }, { demoRestaureLe: new Date(Date.now() - 25 * 3600 * 1000) });
    await Promise.all([demo().expect(200), demo().expect(200)]);
    await new Promise((r) => { setTimeout(r, 300); });
    const { body: retour } = await appel('get', '/api/grimoire').expect(200);
    assert.deepEqual(retour.map((l) => l.book.title).sort(), depart.map((l) => l.book.title).sort());
    assert.doesNotMatch(JSON.stringify(retour), /graffiti/);
    assert.equal(await Book.countDocuments({ visiblePour: { $ne: null } }), 0);
    assert.equal((await Book.findById(nonPrevu.id)).ratings.length, 0);
  });
});

describe('réglages', () => {
  const avec = (env, faire) => {
    const avant = { ...process.env };
    Object.assign(process.env, env);
    try { return faire(); } finally { process.env = avant; }
  };
  const bon = { DATABASE_URI: 'mongodb+srv://moi:mdp@serveur.net/neuve?w=majority', JWT_SECRET: 'x'.repeat(40) };

  it('refuse de démarrer sans base neuve ou en production incomplète', () => {
    avec(bon, () => assert.doesNotThrow(verifierReglages));
    avec({ ...bon, MONGODB_URI: bon.DATABASE_URI }, () => assert.throws(verifierReglages, /première version/));
    avec({ ...bon, MONGODB_URI: 'mongodb+srv://autre:mdp2@Serveur.net/neuve' }, () => assert.throws(verifierReglages, /première version/));
    avec({ ...bon, MONGODB_URI: 'mongodb+srv://moi:mdp@serveur.net/ancienne' }, () => assert.doesNotThrow(verifierReglages));
    avec({ ...bon, DATABASE_URI: 'mongodb+srv://moi:mdp@serveur.net/test', MONGODB_URI: 'mongodb+srv://moi:mdp@serveur.net' }, () => assert.throws(verifierReglages, /première version/));
    ['mongodb+srv://moi:mdp@serveur.net', 'mongodb+srv://moi:mdp@serveur.net/?appName=x', 'serveur.net/neuve'].forEach((DATABASE_URI) => {
      avec({ ...bon, DATABASE_URI }, () => assert.throws(verifierReglages, /nom de la base/));
    });
    avec({ ...bon, JWT_SECRET: 'court' }, () => assert.throws(verifierReglages, /JWT_SECRET/));
    avec({ ...bon, NODE_ENV: 'production' }, () => assert.throws(verifierReglages, /CORS_ORIGINS[\s\S]*CLOUDINARY_URL/));
  });

  it('répond à la vérification de l’hébergeur', async () => {
    const reponse = await request(app).get('/api/sante');
    assert.deepEqual([reponse.status, reponse.body], [200, { ok: true }]);
  });

  it('n’ouvre l’API qu’au site', async () => {
    assert.deepEqual(avec({ CORS_ORIGINS: 'https://a.fr/, https://b.fr' }, originesAutorisees), ['https://a.fr', 'https://b.fr']);
    const permis = await request(app).get('/api/books').set('Origin', 'http://localhost:5173');
    const refuse = await request(app).get('/api/books').set('Origin', 'https://ailleurs.fr');
    assert.equal(permis.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(refuse.headers['access-control-allow-origin'], undefined);
  });
});
