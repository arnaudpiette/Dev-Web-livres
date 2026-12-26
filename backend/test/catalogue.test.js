const {
  after, before, describe, it,
} = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'secret-de-test';
const app = require('../app');
const Book = require('../models/Book');

const MOI = 'lectrice-1';
const jeton = `Bearer ${jwt.sign({ userId: MOI }, process.env.JWT_SECRET)}`;
const livre = (title, author, genre, notes = [], userId = 'proprietaire-secret') => ({
  title,
  author,
  genre,
  year: 2000,
  userId,
  ratings: notes.map(([id, grade]) => ({ userId: id, grade })),
  averageRating: notes.length ? notes.reduce((s, [, g]) => s + g, 0) / notes.length : 0,
});
const titres = (reponse) => reponse.body.books.map((b) => b.title);

let base;
let ids;
before(async () => {
  base = await MongoMemoryServer.create();
  await mongoose.connect(base.getUri('test-catalogue'));
  const crees = await Book.create([
    livre('Les Misérables', 'Victor Hugo', 'Roman', [['votant-secret', 4], [MOI, 5]]),
    livre('L’Écume des jours', 'Boris Vian', 'Roman', [['votant-secret', 3]], MOI),
    livre('Œdipe roi', 'Sophocle', 'Théâtre'),
    livre('Dune (tome 1)', 'Frank Herbert', 'Science-fiction', [['votant-secret', 5]]),
    livre('âme brisée', 'Akira Mizubayashi', 'Roman', [['votant-secret', 2]]),
  ], { ordered: true });
  ids = Object.fromEntries(crees.map((b) => [b.title, b.id]));
});
after(async () => {
  await mongoose.disconnect();
  await base.stop();
});

describe('confidentialité', () => {
  it('ne renvoie ni votants ni propriétaire, dans la liste comme dans le détail', async () => {
    const liste = await request(app).get('/api/books').expect(200);
    const detail = await request(app).get(`/api/books/${ids['Les Misérables']}`).expect(200);
    [liste, detail].forEach(({ text }) => {
      assert.doesNotMatch(text, /secret|lectrice-1|"ratings"|userId/);
    });
    assert.equal(detail.body.averageRating, 4.5);
    assert.equal(detail.body.ratingsCount, 2);
    assert.equal(detail.body.myRating, null);
    assert.equal(detail.body.isOwner, false);
  });

  it('ajoute ma note et mes droits quand je suis connectée', async () => {
    const { body } = await request(app).get('/api/books?sort=titre').set('Authorization', jeton).expect(200);
    const par = Object.fromEntries(body.books.map((b) => [b.title, b]));
    assert.equal(par['Les Misérables'].myRating, 5);
    assert.equal(par['Les Misérables'].isOwner, false);
    assert.equal(par['L’Écume des jours'].myRating, null);
    assert.equal(par['L’Écume des jours'].isOwner, true);
  });

  it('reste lisible avec un jeton périmé', async () => {
    await request(app).get('/api/books').set('Authorization', 'Bearer faux').expect(200);
  });

  it('ne renvoie pas les votants après une note', async () => {
    const { text, body } = await request(app).post(`/api/books/${ids['Œdipe roi']}/rating`)
      .set('Authorization', jeton).send({ rating: 4 }).expect(200);
    assert.doesNotMatch(text, /"ratings"|userId|lectrice-1/);
    assert.equal(body.myRating, 4);
    await Book.updateOne({ _id: ids['Œdipe roi'] }, { ratings: [], averageRating: 0 });
  });
});

describe('recherche', () => {
  const cas = [
    ['miserables', ['Les Misérables']],
    ['HUGO', ['Les Misérables']],
    ["l'ecume", ['L’Écume des jours']],
    ['oedipe', ['Œdipe roi']],
    ['(tome 1)', ['Dune (tome 1)']],
    ['.*', []],
    ['introuvable', []],
  ];
  cas.forEach(([q, attendu]) => it(`« ${q} »`, async () => {
    const reponse = await request(app).get('/api/books').query({ q }).expect(200);
    assert.deepEqual(titres(reponse), attendu);
    assert.equal(reponse.body.total, attendu.length);
  }));

  it('ignore une recherche qui n’est pas du texte', async () => {
    const reponse = await request(app).get('/api/books?q[$ne]=x&genre[$gt]=').expect(200);
    assert.equal(reponse.body.total, 5);
  });
});

describe('filtre, tri et pages', () => {
  it('filtre par genre', async () => {
    const reponse = await request(app).get('/api/books?genre=Roman').expect(200);
    assert.equal(reponse.body.total, 3);
  });
  it('trie par note, par ajout et par titre français', async () => {
    assert.equal(titres(await request(app).get('/api/books?sort=note'))[0], 'Dune (tome 1)');
    assert.equal(titres(await request(app).get('/api/books?sort=titre'))[0], 'âme brisée');
    const recents = titres(await request(app).get('/api/books?sort=recent'));
    assert.equal(recents.length, 5);
    assert.deepEqual(titres(await request(app).get('/api/books?sort=constructor')), titres(await request(app).get('/api/books?sort=note')));
  });
  it('découpe en pages sans doublon', async () => {
    const pages = await Promise.all([1, 2, 3].map((p) => request(app).get(`/api/books?limit=2&page=${p}`)));
    assert.deepEqual(pages.map((p) => p.body.books.length), [2, 2, 1]);
    assert.equal(new Set(pages.flatMap(titres)).size, 5);
    assert.equal(pages[0].body.pages, 3);
  });
  it('borne les valeurs absurdes', async () => {
    await request(app).get('/api/books?page=-4&limit=99999').expect(200);
  });
  it('liste les genres', async () => {
    const { body } = await request(app).get('/api/books/genres').expect(200);
    assert.deepEqual(body, ['Roman', 'Science-fiction', 'Théâtre']);
  });
});

describe('livre inconnu', () => {
  it('répond 404 pour un identifiant mal formé ou absent', async () => {
    await request(app).get('/api/books/nimporte').expect(404);
    await request(app).get(`/api/books/${new mongoose.Types.ObjectId()}`).expect(404);
  });
});

describe('suppression', () => {
  it('supprime un livre sans couverture, seulement pour la personne qui l’a ajouté', async () => {
    const [mien, autre] = await Book.create([livre('À moi', 'x', 'Test', [], MOI), livre('À un autre', 'x', 'Test')], { ordered: true });
    await request(app).delete(`/api/books/${mien.id}`).expect(401);
    await request(app).delete(`/api/books/${autre.id}`).set('Authorization', jeton).expect(403);
    await request(app).delete(`/api/books/${mien.id}`).set('Authorization', jeton).expect(200);
    assert.equal(await Book.countDocuments({ _id: { $in: [mien.id, autre.id] } }), 1);
    await Book.deleteOne({ _id: autre.id });
  });
});
