const {
  after, before, beforeEach, describe, it,
} = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { app, fermerBase, jetonDe, ouvrirBase } = require('./outils');
const Book = require('../models/Book');
const Lecture = require('../models/Lecture');

const ALICE = 'alice-1';
const BRUNO = 'bruno-2';
const SECRET = 'phrase intime d’Alice';
const appel = (methode, url, qui) => {
  const r = request(app)[methode](url);
  return qui ? r.set('Authorization', jetonDe(qui)) : r;
};
let livre;
let url;

before(ouvrirBase);
after(fermerBase);
beforeEach(async () => {
  await Promise.all([Book.deleteMany(), Lecture.deleteMany()]);
  livre = await Book.create({
    title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'Science-fiction', userId: 'autre',
  });
  url = `/api/grimoire/${livre.id}`;
});

describe('grimoire privé', () => {
  it('refuse toute lecture ou écriture sans compte, ou avec un jeton périmé ou forgé', async () => {
    const perime = jetonDe(ALICE, { expiresIn: -1 });
    const sansSignature = `Bearer ${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(`{"userId":"${ALICE}"}`).toString('base64url')}.`;
    for (const jeton of ['', perime, sansSignature]) {
      const avec = (r) => (jeton ? r.set('Authorization', jeton) : r);
      await avec(request(app).get('/api/grimoire')).expect(401);
      await avec(request(app).get(url)).expect(401);
      await avec(request(app).put(url)).send({ etat: 'lu' }).expect(401);
      await avec(request(app).delete(url)).expect(401);
    }
    assert.equal(await Lecture.countDocuments(), 0);
  });

  it('une personne ne peut ni lire, ni modifier, ni effacer la page d’une autre', async () => {
    await appel('put', url, ALICE).send({ etat: 'lu', date: '2026-01-10', texte: SECRET }).expect(200);

    const vues = await Promise.all([
      appel('get', '/api/grimoire', BRUNO), appel('get', url, BRUNO),
      appel('get', `/api/books/${livre.id}`, BRUNO), appel('get', '/api/books', BRUNO), appel('get', '/api/books'),
      appel('get', `${url}?userId=${ALICE}`, BRUNO),
    ]);
    vues.forEach(({ text }) => assert.doesNotMatch(text, /intime|alice|2026-01-10/i));
    assert.deepEqual(vues[0].body, []);
    assert.deepEqual(vues[1].body, { etat: null, date: null, texte: '' });

    // L'identité glissée dans la demande est ignorée : Bruno n'écrit que chez lui.
    await appel('put', url, BRUNO).send({ etat: 'a-lire', texte: 'de Bruno', userId: ALICE }).expect(200);
    await appel('delete', url, BRUNO).send({ userId: ALICE }).expect(200);

    const { body } = await appel('get', url, ALICE).expect(200);
    assert.deepEqual(body, { etat: 'lu', date: '2026-01-10', texte: SECRET });
    assert.equal(await Lecture.countDocuments(), 1);
  });

  it('interdit de garder les pages privées en cache', async () => {
    const reponse = await appel('get', '/api/grimoire', ALICE).expect(200);
    assert.match(reponse.headers['cache-control'], /no-store/);
  });
});

describe('ma page', () => {
  it('n’enregistre que ce qui change', async () => {
    await appel('put', url, ALICE).send({ etat: 'lu', texte: 'Beau.' }).expect(200);
    await appel('put', url, ALICE).send({ date: '2026-02-01' }).expect(200);
    const { body } = await appel('put', url, ALICE).send({ etat: 'en-cours' }).expect(200);
    assert.deepEqual(body, { etat: 'en-cours', date: '2026-02-01', texte: 'Beau.' });
  });

  it('garde une seule page par personne et par livre, même en simultané', async () => {
    const reponses = await Promise.all(Array.from({ length: 12 }, () => appel('put', url, ALICE).send({ etat: 'a-lire' })));
    reponses.forEach((r) => assert.equal(r.status, 200));
    assert.equal(await Lecture.countDocuments(), 1);
  });

  it('liste mes livres avec ma note, le plus récent d’abord', async () => {
    const autre = await Book.create({
      title: 'Nadja', author: 'André Breton', year: 1928, genre: 'Récit', userId: 'autre',
    });
    await appel('put', url, ALICE).send({ etat: 'lu' }).expect(200);
    await appel('put', `/api/books/${livre.id}/rating`, ALICE).send({ rating: 4 }).expect(200);
    await appel('put', `/api/grimoire/${autre.id}`, ALICE).send({ etat: 'en-cours' }).expect(200);
    const { body, text } = await appel('get', '/api/grimoire', ALICE).expect(200);
    assert.deepEqual(body.map((l) => [l.book.title, l.etat, l.book.myRating]), [['Nadja', 'en-cours', null], ['Dune', 'lu', 4]]);
    assert.doesNotMatch(text, /userId|"ratings"|alice/);
  });

  it('refuse les valeurs invalides', async () => {
    await appel('put', url, ALICE).send({ texte: 'sans état' }).expect(400);
    await appel('put', url, ALICE).send({ etat: 'lu' }).expect(200);
    const invalides = [
      {}, { etat: 'fini' }, { etat: { $ne: null } }, { date: '2026-02-30' }, { date: '01/02/2026' }, { date: '2999-01-01' },
      { texte: 'a'.repeat(5001) }, { texte: { $set: 1 } },
    ];
    for (const corps of invalides) await appel('put', url, ALICE).send(corps).expect(400);
    await appel('put', url, ALICE).set('Content-Type', 'application/json').send('{oups').expect(400);
    await appel('put', `/api/grimoire/${new mongoose.Types.ObjectId()}`, ALICE).send({ etat: 'lu' }).expect(404);
    await appel('put', '/api/grimoire/nimporte', ALICE).send({ etat: 'lu' }).expect(404);
  });

  it('retirer un livre retire aussi ma note, pas celle des autres', async () => {
    await appel('put', url, ALICE).send({ etat: 'lu' });
    await appel('put', `/api/books/${livre.id}/rating`, ALICE).send({ rating: 1 });
    await appel('put', `/api/books/${livre.id}/rating`, BRUNO).send({ rating: 5 });
    const { body } = await appel('delete', url, ALICE).expect(200);
    assert.equal(body.averageRating, 5);
    assert.equal(body.ratingsCount, 1);
    assert.equal(await Lecture.countDocuments(), 0);
  });
});

describe('notes', () => {
  const noter = (qui, rating) => appel('put', `/api/books/${livre.id}/rating`, qui).send({ rating });
  const etat = ({ body }) => [body.averageRating, body.ratingsCount, body.myRating];

  it('recalcule la moyenne quand une note est ajoutée, changée puis retirée', async () => {
    assert.deepEqual(etat(await noter(ALICE, 5)), [5, 1, 5]);
    assert.deepEqual(etat(await noter(BRUNO, 2)), [3.5, 2, 2]);
    assert.deepEqual(etat(await noter(ALICE, 3)), [2.5, 2, 3]);
    assert.deepEqual(etat(await appel('delete', `/api/books/${livre.id}/rating`, BRUNO)), [3, 1, null]);
    assert.deepEqual(etat(await appel('delete', `/api/books/${livre.id}/rating`, ALICE)), [0, 0, null]);
    assert.deepEqual(etat(await appel('delete', `/api/books/${livre.id}/rating`, ALICE)), [0, 0, null]);
  });

  it('reste juste avec 40 notes simultanées de 20 personnes', async () => {
    await Promise.all(Array.from({ length: 40 }, (_, i) => noter(`lecteur-${i % 20}`, (i % 5) + 1)));
    const { ratings, averageRating } = await Book.findById(livre.id).lean();
    assert.equal(ratings.length, 20);
    assert.equal(new Set(ratings.map((r) => r.userId)).size, 20);
    assert.ok(Math.abs(averageRating - ratings.reduce((s, r) => s + r.grade, 0) / 20) < 1e-9);
  });

  it('n’accepte que des entiers de 1 à 5, avec un compte', async () => {
    for (const note of [0, 6, 2.5, '4', null, [3], { $gt: 0 }]) await noter(ALICE, note).expect(400);
    await noter(null, 4).expect(401);
    assert.equal((await Book.findById(livre.id)).ratings.length, 0);
  });
});

describe('suppression d’un livre', () => {
  it('refusée tant qu’il est dans le grimoire d’une autre personne', async () => {
    const mien = await Book.create({
      title: 'À moi', author: 'x', year: 2000, genre: 'Essai', userId: ALICE,
    });
    await appel('put', `/api/grimoire/${mien.id}`, ALICE).send({ etat: 'lu' });
    await appel('put', `/api/grimoire/${mien.id}`, BRUNO).send({ etat: 'a-lire' });
    const refus = await appel('delete', `/api/books/${mien.id}`, ALICE).expect(409);
    assert.match(refus.body.message, /grimoire d’une autre personne/);
    await appel('delete', `/api/grimoire/${mien.id}`, BRUNO).expect(200);
    await appel('delete', `/api/books/${mien.id}`, ALICE).expect(200);
    assert.equal(await Lecture.countDocuments(), 0);
  });
});
