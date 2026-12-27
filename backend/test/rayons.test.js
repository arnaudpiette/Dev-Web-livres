const {
  after, before, describe, it,
} = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, fermerBase, jetonDe, ouvrirBase } = require('./outils');
const Book = require('../models/Book');

const MOI = 'lectrice-1';
const lire = (jeton) => {
  const demande = request(app).get('/api/books/rayons');
  return (jeton ? demande.set('Authorization', jeton) : demande).expect(200);
};

before(async () => {
  await ouvrirBase();
  const livre = (genre, i, note = 0, plus = {}) => ({
    title: `${genre} ${i}`,
    author: 'Autrice',
    genre,
    year: 2000,
    userId: 'proprietaire-secret',
    ratings: note ? [{ userId: 'votant-secret', grade: note }] : [],
    averageRating: note,
    ...plus,
  });
  const lot = (genre, n, note) => Array.from({ length: n }, (_, i) => livre(genre, i, note?.(i)));
  await Book.create([
    ...lot('Roman', 14, (i) => (i < 3 ? 5 - i : 0)),
    ...lot('Manga', 6, () => 4),
    ...lot('Essai', 2),
    livre('Poésie', 0),
    livre('Essai', 'privé', 5, { visiblePour: MOI, userId: MOI }),
  ], { ordered: true });
});
after(fermerBase);

describe('rayons de l’accueil', () => {
  it('range les sélections, puis les genres fournis, puis le reste', async () => {
    const { body } = await lire();
    assert.deepEqual(body.rayons.map((r) => r.titre), ['Ajouts récents', 'Les mieux notés', 'Roman', 'Manga', 'À découvrir aussi']);
    const [recents, notes, romans, , autres] = body.rayons;
    assert.equal(recents.ids.length, 12);
    assert.equal(romans.ids.length, 12);
    assert.equal(romans.total, 14);
    assert.equal(autres.ids.length, 3);
    assert.equal(body.total, 23);
    assert.ok(!notes.ids.some((id) => recents.ids.includes(id)), 'pas de répétition entre les deux premiers');
  });

  it('donne chaque livre une seule fois, et tous ceux des rayons', async () => {
    const { body } = await lire();
    const connus = body.books.map((b) => b.id);
    assert.equal(new Set(connus).size, connus.length);
    assert.ok(body.rayons.flatMap((r) => r.ids).every((id) => connus.includes(id)));
  });

  it('commence chaque genre par ses livres les mieux notés', async () => {
    const { body } = await lire();
    const par = Object.fromEntries(body.books.map((b) => [b.id, b]));
    assert.deepEqual(body.rayons[2].ids.slice(0, 3).map((id) => par[id].averageRating), [5, 4, 3]);
  });

  it('ne montre un livre privé qu’à sa propriétaire, et aucun identifiant', async () => {
    const [public_, mien] = await Promise.all([lire(), lire(jetonDe(MOI))]);
    assert.doesNotMatch(public_.text, /privé|secret|lectrice-1|"ratings"|userId/);
    assert.match(mien.text, /Essai privé/);
    assert.equal(mien.body.total, 24);
  });
});
