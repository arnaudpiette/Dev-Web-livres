import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Livre, { alleger } from './Livre';
import { couleurPlat, PLATS, TEXTE_PLAT } from './couleurs';

const book = { title: 'La Marée basse', author: 'Inès Corvall', imageUrl: 'https://exemple.fr/a.webp' };

const luminance = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('Livre', () => {
  it('montre la couverture quand elle existe', () => {
    const { container } = render(<Livre book={book} />);
    expect(container.querySelector('img')).toHaveAttribute('src', book.imageUrl);
    expect(screen.queryByText(book.title)).toBeNull();
  });

  it('génère un livre uni sans couverture', () => {
    const { container } = render(<Livre book={{ ...book, imageUrl: null }} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(book.title)).toBeInTheDocument();
    expect(screen.getByText(book.author)).toBeInTheDocument();
  });

  it('se replie sur le livre uni si l’image ne charge pas', () => {
    const { container } = render(<Livre book={book} />);
    fireEvent.error(container.querySelector('img'));
    expect(screen.getByText(book.title)).toBeInTheDocument();
  });

  it('garde la même couleur pour un même titre et respecte celle du livre', () => {
    expect(couleurPlat(book)).toBe(couleurPlat({ ...book }));
    expect(couleurPlat({ ...book, coverColor: '#ABCDEF' })).toBe('#ABCDEF');
    expect(PLATS).toContain(couleurPlat({ ...book, coverColor: 'red;}' }));
  });

  it('reste lisible sur tous les plats (AA)', () => {
    PLATS.forEach((plat) => expect(contraste(plat, TEXTE_PLAT)).toBeGreaterThanOrEqual(4.5));
  });
});

describe('alleger', () => {
  it('ne demande une taille réduite qu’à Cloudinary', () => {
    const base = 'https://res.cloudinary.com/compte/image/upload/';
    expect(alleger(`${base}v12/grimoire/a.webp`)).toBe(`${base}f_auto,q_auto,c_limit,w_600/v12/grimoire/a.webp`);
    ['https://covers.openlibrary.org/b/id/1-L.jpg', 'http://localhost:4000/images/a.webp', 'blob:http://x/1'].forEach((url) => {
      expect(alleger(url)).toBe(url);
    });
  });
});
