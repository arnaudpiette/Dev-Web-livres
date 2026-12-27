import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  ACCUEIL, NOM, descriptionLivre, titreLivre,
} from '../src/lib/seo';
import { INFORMATIONS } from '../src/lib/informations';

const echapper = (texte) => String(texte)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const TETE = /<!--referencement-->[\s\S]*?<!--\/referencement-->/;
const SECOURS = /<noscript>[\s\S]*?<\/noscript>/;
const ILLUSTRATION = 'c_pad,b_rgb:F3F1EB,w_1200,h_630/f_jpg,q_auto';

/** La couverture au milieu d'une image large, au format attendu par les messageries. */
const illustrer = ({ imageUrl }) => (imageUrl?.includes('res.cloudinary.com')
  ? imageUrl.replace('/image/upload/', `/image/upload/${ILLUSTRATION}/`).replace(/\.\w+$/, '.jpg')
  : null);

function entete({
  titre, description, url, image, type = 'website', donnees,
}) {
  const metas = [
    ['name', 'description', description],
    ['property', 'og:type', type],
    ['property', 'og:site_name', NOM],
    ['property', 'og:locale', 'fr_FR'],
    ['property', 'og:title', titre],
    ['property', 'og:description', description],
    ['property', 'og:url', url],
    ['property', 'og:image', image],
    ['property', 'og:image:width', 1200],
    ['property', 'og:image:height', 630],
    ['name', 'twitter:card', 'summary_large_image'],
  ].filter(([, , valeur]) => valeur);
  return [
    `<title>${echapper(titre)}</title>`,
    ...metas.map(([cle, nom, valeur]) => `<meta ${cle}="${nom}" content="${echapper(valeur)}" />`),
    url && `<link rel="canonical" href="${echapper(url)}" />`,
    donnees && `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...donnees }).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
}

/**
 * Une vraie page par livre, avec son titre, sa description et son image, plus le plan du site.
 * `site` : où cette version est publiée. `officiel` : l'adresse que les moteurs doivent retenir.
 */
export default function referencement({ site, officiel, lireCatalogue }) {
  let dossier = '';
  let livres = [];
  const partage = `${officiel}/partage.jpg`;
  const adresse = (livre) => `${officiel}/livre/${livre.id}`;
  const lien = (livre) => `<li><a href="${echapper(`${site}/livre/${livre.id}`)}">${echapper(`${livre.title}, ${livre.author}`)}</a></li>`;

  const accueil = () => entete({
    ...ACCUEIL,
    url: `${officiel}/`,
    image: partage,
    donnees: {
      '@type': 'WebSite', name: NOM, url: `${officiel}/`, description: ACCUEIL.description, inLanguage: 'fr',
    },
  });
  const pageLivre = (livre) => entete({
    titre: titreLivre(livre),
    description: descriptionLivre(livre),
    url: adresse(livre),
    image: illustrer(livre) ?? partage,
    type: 'book',
    donnees: {
      '@type': 'Book',
      name: livre.title,
      author: { '@type': 'Person', name: livre.author },
      datePublished: String(livre.year),
      genre: livre.genre,
      url: adresse(livre),
      ...(livre.imageUrl && { image: livre.imageUrl }),
    },
  });

  return {
    name: 'referencement',
    apply: 'build',
    configResolved(config) { dossier = resolve(config.root, config.build.outDir); },
    async transformIndexHtml() { livres = (await lireCatalogue())?.books ?? []; },
    closeBundle() {
      const modele = readFileSync(join(dossier, 'index.html'), 'utf8');
      const ecrire = (nom, tete, secours) => writeFileSync(join(dossier, nom), modele
        .replace(TETE, () => tete)
        .replace(SECOURS, () => `<noscript>${secours}<p>Ce site a besoin de JavaScript pour fonctionner.</p></noscript>`));

      // Toutes les autres adresses : pas d'adresse officielle, la page la donne elle-même une fois affichée.
      ecrire('page.html', entete({ ...ACCUEIL, image: partage }), '');
      ecrire('index.html', accueil(), `<h1>${echapper(ACCUEIL.titre)}</h1><p>${echapper(ACCUEIL.description)}</p><ul>${livres.map(lien).join('')}</ul>`);
      mkdirSync(join(dossier, 'livre'), { recursive: true });
      livres.forEach((livre) => ecrire(
        `livre/${livre.id}.html`,
        pageLivre(livre),
        `<h1>${echapper(livre.title)}</h1><p>${echapper(descriptionLivre(livre))}</p><p><a href="${site}/">Tout le catalogue</a></p>`,
      ));

      INFORMATIONS.forEach(({ chemin, titre, description }) => ecrire(
        `${chemin.slice(1)}.html`,
        entete({
          titre: `${titre} | ${NOM}`, description, url: `${officiel}${chemin}`, image: partage,
        }),
        `<h1>${echapper(titre)}</h1><p>${echapper(description)}</p>`,
      ));

      if (site !== officiel) return;
      const adresses = [`${officiel}/`, ...livres.map(adresse), ...INFORMATIONS.map(({ chemin }) => `${officiel}${chemin}`)];
      writeFileSync(join(dossier, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${adresses.map((a) => `  <url><loc>${echapper(a)}</loc></url>`).join('\n')}\n</urlset>\n`);
      writeFileSync(join(dossier, 'robots.txt'), `User-agent: *\nDisallow:\n\nSitemap: ${officiel}/sitemap.xml\n`);
    },
  };
}
