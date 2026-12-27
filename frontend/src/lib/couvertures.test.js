import {
  afterEach, beforeEach, expect, it, vi,
} from 'vitest';
import { chercherCouverture } from './couvertures';

const image = () => new Response(new Uint8Array(2000), { headers: { 'content-type': 'image/jpeg' } });
const absente = () => new Response('erreur', { status: 500 });
const signal = () => new AbortController().signal;
let appels;
let repondre;
beforeEach(() => {
  appels = [];
  URL.createObjectURL = () => 'blob:couverture';
  vi.stubGlobal('fetch', vi.fn(async (url) => { appels.push(url); return repondre(url); }));
});
afterEach(() => vi.unstubAllGlobals());

it('essaie chaque édition à la BnF, puis Open Library, et retient le résultat', async () => {
  repondre = (url) => (url.includes('openlibrary') ? image() : absente());
  const notices = [{ ark: 'cb1' }, { ark: 'cb2', isbn: '9782070360024' }];
  expect((await chercherCouverture(notices, signal())).imageUrl).toBe('blob:couverture');
  expect(appels.map((u) => new URL(u).hostname)).toEqual(['openapi.bnf.fr', 'openapi.bnf.fr', 'covers.openlibrary.org']);
  await chercherCouverture(notices, signal());
  expect(appels).toHaveLength(3);
});

it('réessaie plus tard après une panne, mais pas après une vraie absence', async () => {
  repondre = () => { throw new TypeError('coupé'); };
  expect(await chercherCouverture([{ ark: 'cb3' }], signal())).toBeNull();
  repondre = absente;
  expect(await chercherCouverture([{ ark: 'cb3' }], signal())).toBeNull();
  expect(await chercherCouverture([{ ark: 'cb3' }], signal())).toBeNull();
  expect(appels).toHaveLength(2);
});

it('ne fait jamais plus de deux demandes à la fois', async () => {
  let ouvertes = 0;
  let maximum = 0;
  repondre = async () => {
    ouvertes += 1;
    maximum = Math.max(maximum, ouvertes);
    await new Promise((r) => { setTimeout(r, 5); });
    ouvertes -= 1;
    return image();
  };
  await Promise.all(['a', 'b', 'c', 'd', 'e', 'f'].map((ark) => chercherCouverture([{ ark }], signal())));
  expect(maximum).toBe(2);
  expect(appels).toHaveLength(6);
});
