import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CONTACT, INFORMATIONS } from '../../lib/informations';
import Informations from './Informations';

describe('Pages d’information', () => {
  it.each(INFORMATIONS.map(({ chemin, titre }) => [chemin, titre]))('%s affiche son titre et un moyen de contact', (chemin, titre) => {
    render(<MemoryRouter initialEntries={[chemin]}><Informations chemin={chemin} /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titre);
    expect(screen.getAllByRole('link', { name: 'formulaire de contact' })[0].getAttribute('href')).toBe(CONTACT);
    expect(document.title).toContain(titre);
  });
});
