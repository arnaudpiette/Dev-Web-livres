// Ce que lisent les moteurs de recherche et les messageries. Sert aussi à la construction du site.
export const NOM = 'Mon Vieux Grimoire';
export const ACCUEIL = {
  titre: `${NOM}, carnet de lecture en ligne`,
  description: 'Votre carnet de lecture en ligne : notez vos livres, écrivez ce que vous en pensez, et parcourez un catalogue de romans, de mangas, de thrillers et de livres jeunesse.',
};

export const titreLivre = ({ title, author }) => `${title}, ${author} | ${NOM}`;
export const descriptionLivre = ({
  title, author, genre, year,
}) => `${title}, par ${author}. ${genre}, ${year}. Notez ce livre, écrivez ce que vous en pensez et gardez-le dans votre carnet de lecture.`;

const balise = (nom, attributs) => {
  const selecteur = Object.entries(attributs).map(([cle, valeur]) => `[${cle}="${valeur}"]`).join('');
  const presente = document.head.querySelector(`${nom}${selecteur}`);
  if (presente) return presente;
  const creee = Object.assign(document.createElement(nom), attributs);
  document.head.append(creee);
  return creee;
};

/** Titre de la page affichée, et son adresse officielle. Sans `chemin`, la page n'est pas à référencer. */
export function decrire(titre, chemin) {
  document.title = titre;
  const officielle = import.meta.env.VITE_CANONICAL_URL || import.meta.env.VITE_SITE_URL;
  if (chemin && officielle) {
    balise('link', { rel: 'canonical' }).href = `${officielle.replace(/\/$/, '')}${chemin}`;
    document.head.querySelector('meta[name="robots"]')?.remove();
  } else {
    document.head.querySelector('link[rel="canonical"]')?.remove();
    if (!chemin) balise('meta', { name: 'robots' }).content = 'noindex';
  }
}
