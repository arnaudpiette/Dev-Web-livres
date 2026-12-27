const {
  after, before, beforeEach, describe, it,
} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const sharp = require('sharp');
const { app, fermerBase, jetonDe, ouvrirBase, simulerReseau } = require('./outils');
const Book = require('../models/Book');
const { signer } = require('../utils/images');

const MOI = 'a'.repeat(24);
const AUTRE = 'b'.repeat(24);
const IMAGES = path.join(__dirname, '..', 'images');
const DUNE = {
  title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'Science-fiction',
};
const appel = (methode, url, qui = MOI) => request(app)[methode](url).set('Authorization', jetonDe(qui));
const fichiers = () => new Set(fs.readdirSync(IMAGES));
let png;
let avant;

before(async () => {
  await ouvrirBase();
  avant = fichiers();
  png = await sharp({
    create: {
      width: 300, height: 450, channels: 3, background: '#7A2E2A',
    },
  }).png().toBuffer();
});
beforeEach(() => Book.deleteMany());
after(async () => {
  // Seulement les images créées par ces tests.
  [...fichiers()].filter((f) => !avant.has(f)).forEach((f) => fs.unlinkSync(path.join(IMAGES, f)));
  await fermerBase();
});

describe('ajout', () => {
  it('crée un livre sans couverture', async () => {
    const { body, text } = await appel('post', '/api/books').send({ ...DUNE, userId: 'autre', averageRating: 5, visiblePour: 'x' }).expect(201);
    assert.equal(body.isOwner, true);
    assert.equal(body.averageRating, 0);
    assert.equal(body.imageUrl, null);
    assert.doesNotMatch(text, /userId|visiblePour|imageId/);
  });

  it('refuse un doublon malgré accents, casse et ponctuation, et propose le livre existant', async () => {
    const premier = await appel('post', '/api/books').send({ ...DUNE, title: 'L’Écume des jours', author: 'Boris Vian' }).expect(201);
    const { body } = await appel('post', '/api/books', AUTRE).send({ ...DUNE, title: "l'ecume  des JOURS", author: 'boris vian' }).expect(409);
    assert.equal(body.book.id, premier.body.id);
  });

  it('refuse un doublon même si deux personnes l’ajoutent au même instant', async () => {
    const reponses = await Promise.all(Array.from({ length: 6 }, (_, i) => appel('post', '/api/books', String(i).repeat(24)).send(DUNE)));
    assert.deepEqual(reponses.map((r) => r.status).sort(), [201, 409, 409, 409, 409, 409]);
    assert.equal(await Book.countDocuments(), 1);
  });

  it('valide les champs', async () => {
    const invalides = [
      { title: ' ' }, { title: { $ne: 1 } }, { author: '' }, { year: 'abc' }, { year: 3000 }, { year: null }, { year: '' },
      { genre: 'Inconnu' }, { title: 'a'.repeat(201) }, { coverId: 'https://ailleurs.fr/a.jpg' }, { coverId: -1 },
    ];
    for (const champ of invalides) await appel('post', '/api/books').send({ ...DUNE, ...champ }).expect(400);
    await request(app).post('/api/books').send(DUNE).expect(401);
  });
});

describe('image envoyée', () => {
  const envoyer = (r, livre, contenu = png, type = 'image/png') => r.field('book', JSON.stringify(livre))
    .attach('image', contenu, { filename: '../../a.png', contentType: type });

  it('la range, retient sa couleur, puis l’efface quand elle est remplacée ou que le livre part', async () => {
    const { body } = await envoyer(appel('post', '/api/books'), DUNE).expect(201);
    const nom = path.basename(body.imageUrl);
    assert.ok(fichiers().has(nom));
    assert.match(body.coverColor, /^#[0-9a-f]{6}$/);

    const modifie = await envoyer(appel('put', `/api/books/${body.id}`), { ...DUNE, year: 1966 }).expect(200);
    assert.equal(modifie.body.year, 1966);
    assert.ok(!fichiers().has(nom));
    const nouveau = path.basename(modifie.body.imageUrl);
    assert.ok(fichiers().has(nouveau));

    await appel('put', `/api/books/${body.id}`, AUTRE).send(DUNE).expect(403);
    await appel('delete', `/api/books/${body.id}`).expect(200);
    assert.ok(!fichiers().has(nouveau));
  });

  it('refuse un autre format, une fausse image ou un fichier trop lourd', async () => {
    const nombre = fichiers().size;
    await envoyer(appel('post', '/api/books'), DUNE, Buffer.from('<svg/>'), 'image/svg+xml').expect(400);
    await envoyer(appel('post', '/api/books'), DUNE, Buffer.from('pas une image')).expect(400);
    await envoyer(appel('post', '/api/books'), DUNE, Buffer.alloc(5 * 1024 * 1024 + 1)).expect(400);
    assert.equal(fichiers().size, nombre);
    assert.equal(await Book.countDocuments(), 0);
  });
});

describe('Cloudinary', () => {
  it('signe comme dans l’exemple de sa documentation', () => {
    const params = { timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop' };
    assert.equal(signer(params, 'abcd'), 'bfd09f95f331f558cbd1320e67aa8d488770583e');
  });

  it('y envoie l’image sans jamais transmettre le secret, et l’y supprime', async (t) => {
    process.env.CLOUDINARY_URL = 'cloudinary://cle:motsecret@compte';
    t.after(() => { delete process.env.CLOUDINARY_URL; });
    const envois = [];
    const adresses = simulerReseau(t, async (url, { body }) => {
      envois.push(Object.fromEntries(body));
      return Response.json({ secure_url: 'https://res.cloudinary.com/compte/a.webp', public_id: 'grimoire/a' });
    });
    const { body } = await appel('post', '/api/books').field('book', JSON.stringify(DUNE)).attach('image', png, { filename: 'a.png', contentType: 'image/png' }).expect(201);
    assert.equal(body.imageUrl, 'https://res.cloudinary.com/compte/a.webp');
    await appel('delete', `/api/books/${body.id}`).expect(200);
    assert.deepEqual(adresses.map((a) => a.split('/').at(-1)), ['upload', 'destroy']);
    assert.equal(envois[1].public_id, 'grimoire/a');
    assert.doesNotMatch(JSON.stringify(envois), /motsecret/);
  });
});

describe('Open Library', () => {
  const trier = (fiches) => appel('post', '/api/books/suggestions').send({ fiches });
  const docs = [{
    title: 'The Plague', author_name: ['Albert Camus'], first_publish_year: 1942, cover_i: 1,
    editions: { docs: [{ title: 'la peste', cover_i: 2, language: ['fre'] }] },
  }, { title: 'LA PESTE', author_name: ['Albert [pseud.] Camus'], first_publish_year: 2009 }, { title: 'Sans auteur' }];

  it('propose l’édition française et signale les livres déjà au catalogue', async (t) => {
    const existant = await appel('post', '/api/books').send({ ...DUNE, title: 'La Peste', author: 'Albert Camus' }).expect(201);
    const adresses = simulerReseau(t, () => { throw new Error('le serveur ne cherche pas lui-même'); });
    const { body } = await trier(docs).expect(200);
    assert.equal(body.length, 1);
    assert.equal(body[0].title, 'La peste');
    assert.equal(body[0].year, 1942);
    assert.equal(body[0].coverId, 2);
    assert.equal(body[0].book.id, existant.body.id);
    assert.equal(adresses.length, 0);
    await request(app).post('/api/books/suggestions').send({ fiches: docs }).expect(401);
  });

  it('retire les images pour adultes, et garde les romans sans leur couverture', async () => {
    const fiche = (title, subject, auteur = 'Essai') => ({
      title, subject, author_name: [auteur], first_publish_year: 1999, cover_i: 7,
    });
    const { body } = await trier([
      fiche('Calendrier', ['Photography of men', 'Photography, erotic'], 'Studio'),
      fiche('Nus', ['Photography of the nude'], 'Studio'),
      fiche('Autre album, sans sujet', undefined, 'Studio'),
      fiche('Bande dessinée', ['Comics & graphic novels, erotica'], 'Dessinateur'),
      fiche('Les Liaisons dangereuses', ['French fiction', 'Fiction, erotica, general']),
      fiche('Delta de Vénus', ['Histoires érotiques']),
      fiche('La Sclérose', ['Sclerotic diseases']),
      fiche('Le Nu dans la peinture', ['Nude in art']),
      fiche('Sans sujet', undefined),
    ]).expect(200);
    assert.deepEqual(body.map((b) => [b.title, b.coverId]), [
      ['Autre album, sans sujet', null], ['Les Liaisons dangereuses', null], ['Delta de Vénus', null],
      ['La Sclérose', 7], ['Le Nu dans la peinture', 7], ['Sans sujet', 7],
    ]);
  });

  it('transmet les références de la BnF, seulement si elles sont bien formées', async () => {
    const { body } = await trier([{
      title: 'Violette', author_name: ['Paul Martin'], notices: [{ ark: 'cb457197460', isbn: '9782377312245' }, { ark: '../x', isbn: 'a' }, null],
    }, { title: 'Autre', author_name: ['B'], notices: 'x' }]).expect(200);
    assert.deepEqual(body[0].notices, [{ ark: 'cb457197460', isbn: '9782377312245' }]);
    assert.equal('notices' in body[1], false);
  });

  it('ignore les fiches abîmées et refuse une demande sans liste', async () => {
    const { body } = await trier([
      null, 'texte', [], { title: 'Sans auteur', editions: { docs: [{ language: 5 }] } }, { title: { $ne: 1 }, author_name: ['A'] }, { title: 'x'.repeat(201), author_name: ['A'] },
      { title: 'Bon', author_name: ['A'], cover_i: 'https://ailleurs.fr/a.jpg', first_publish_year: 'abc' },
    ]).expect(200);
    assert.deepEqual(body, [{
      title: 'Bon', author: 'A', year: null, coverId: null, imageUrl: null, book: null,
    }]);
    await trier({ $ne: 1 }).expect(400);
    await appel('post', '/api/books/suggestions').expect(400);
  });

  it('copie la couverture en suivant archive.org, et aucun autre domaine', async (t) => {
    const vers = (location) => new Response(null, { status: 302, headers: { location } });
    let cible = 'https://ia800.us.archive.org/a.jpg';
    const adresses = simulerReseau(t, (url) => (url.hostname === 'covers.openlibrary.org' ? vers(cible) : new Response(png)));
    const { body } = await appel('post', '/api/books').send({ ...DUNE, coverId: 42 }).expect(201);
    assert.match(body.imageUrl, /\/images\/.+\.webp$/);
    assert.equal(adresses.length, 2);

    for (cible of ['http://169.254.169.254/latest', 'https://archive.org.pirate.fr/a.jpg', 'http://archive.org/a.jpg', 'https://archive.org:8443/a.jpg']) {
      adresses.length = 0;
      await Book.deleteMany();
      const refus = await appel('post', '/api/books').send({ ...DUNE, coverId: 42 }).expect(201);
      assert.equal(adresses.length, 1, cible);
      assert.equal(refus.body.imageUrl, 'https://covers.openlibrary.org/b/id/42-L.jpg');
    }
  });
});
