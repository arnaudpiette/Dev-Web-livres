import {
  afterEach, beforeEach, expect, test, vi,
} from 'vitest';
import { adresseLivre, partagerLivre } from './partager';

const LIVRE = { id: 'abc', title: 'Akira', author: 'Katsuhiro Ōtomo' };
const ADRESSE = 'https://exemple.fr/livre/abc';

function installer({ tactile, share, writeText }) {
  vi.stubGlobal('window', { location: { origin: 'https://exemple.fr' }, matchMedia: () => ({ matches: tactile }) });
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
}

let copier;
beforeEach(() => { copier = vi.fn().mockResolvedValue(); });
afterEach(() => vi.unstubAllGlobals());

test('le lien mène toujours à la page publique du livre', () => {
  installer({ tactile: false });
  expect(adresseLivre('abc')).toBe(ADRESSE);
});

test('à la souris, le lien est copié', async () => {
  const share = vi.fn();
  installer({ tactile: false, share, writeText: copier });
  expect(await partagerLivre(LIVRE)).toBe('copie');
  expect(copier).toHaveBeenCalledWith(ADRESSE);
  expect(share).not.toHaveBeenCalled();
});

test('au doigt, le partage de l’appareil s’ouvre', async () => {
  const share = vi.fn().mockResolvedValue();
  installer({ tactile: true, share, writeText: copier });
  expect(await partagerLivre(LIVRE)).toBe('partage');
  expect(share).toHaveBeenCalledWith({ title: 'Akira', text: 'Akira, Katsuhiro Ōtomo', url: ADRESSE });
});

test('un partage annulé ne copie rien', async () => {
  const share = vi.fn().mockRejectedValue(Object.assign(new Error('annulé'), { name: 'AbortError' }));
  installer({ tactile: true, share, writeText: copier });
  expect(await partagerLivre(LIVRE)).toBe('annule');
  expect(copier).not.toHaveBeenCalled();
});

test('sans accès au presse-papiers, l’échec est signalé', async () => {
  installer({ tactile: false, writeText: vi.fn().mockRejectedValue(new Error('refusé')) });
  expect(await partagerLivre(LIVRE)).toBe('echec');
});
