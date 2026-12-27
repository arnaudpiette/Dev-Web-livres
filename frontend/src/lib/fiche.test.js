import {
  beforeEach, describe, expect, it,
} from 'vitest';
import fiche, { choisirFiche } from './fiche';

describe('place d’un livre présent dans plusieurs rayons', () => {
  let places;
  beforeEach(() => {
    document.body.innerHTML = '<a data-fiche="x"></a><a data-fiche="x"></a>';
    places = [...document.querySelectorAll('a')];
  });

  it('garde celle où le livre a été pris', () => {
    choisirFiche('x', places[1]);
    expect(fiche('x')).toBe(places[1]);
  });

  it('en retrouve une autre si elle a disparu, puis n’en change plus', () => {
    choisirFiche('x', places[1]);
    places[1].remove();
    expect(fiche('x')).toBe(places[0]);
    document.body.prepend(places[1]);
    expect(fiche('x')).toBe(places[0]);
  });

  it('rend null quand le livre n’est pas dans la page', () => {
    document.body.innerHTML = '';
    expect(fiche('x')).toBeNull();
  });
});
