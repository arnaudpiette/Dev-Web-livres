// Livres fictifs : titres, auteurs et couvertures inventés pour le prototype.
const T = 'font-family="Libre Baskerville, Georgia, serif"';
const S = 'font-family="DM Sans, sans-serif" font-weight="500"';
const svg = (contenu) => `<svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${contenu}</svg>`;

export const livres = [
  {
    id: 'maree-basse', titre: 'La Marée basse', auteur: 'Inès Corvall', annee: 2014, genre: 'Roman', moyenne: 4.3, votes: 12, plat: '#1F4E5F',
    image: svg(`<rect width="400" height="600" fill="#E9DFC9"/><circle cx="268" cy="212" r="62" fill="#E2683C"/>
      <path d="M0 300Q100 270 200 300T400 300V600H0Z" fill="#7FB0AE"/><path d="M0 372Q100 344 200 372T400 372V600H0Z" fill="#3D7F8A"/><path d="M0 450Q100 424 200 450T400 450V600H0Z" fill="#1F4E5F"/>
      <text x="48" y="86" ${T} font-size="44" fill="#1F4E5F">La Marée</text><text x="48" y="136" ${T} font-size="44" fill="#1F4E5F">basse</text><text x="48" y="556" ${S} font-size="19" fill="#E9DFC9">Inès Corvall</text>`),
  },
  {
    id: 'hiver-sans-horloge', titre: 'Un hiver sans horloge', auteur: 'Théo Marchand', annee: 2008, genre: 'Récit', moyenne: 3.8, votes: 9, plat: '#C7372F',
    image: svg(`<rect width="400" height="600" fill="#C7372F"/><circle cx="212" cy="356" r="138" fill="#F6EEE3"/><path d="M212 356V252M212 356L286 398" stroke="#C7372F" stroke-width="9" stroke-linecap="round"/>
      <text x="48" y="84" ${T} font-size="38" fill="#F6EEE3">Un hiver</text><text x="48" y="130" ${T} font-size="38" fill="#F6EEE3">sans horloge</text><text x="48" y="556" ${S} font-size="19" fill="#F6EEE3">Théo Marchand</text>`),
  },
  {
    id: 'oiseaux-de-santorre', titre: 'Les Oiseaux de Santorre', auteur: 'Mila Revane', annee: 2021, genre: 'Fantastique', moyenne: 4.6, votes: 21, plat: '#22304F',
    image: svg(`<rect width="400" height="600" fill="#22304F"/><g fill="#F2C14E"><path d="M70 420L190 350L150 440Z"/><path d="M190 350L330 300L226 398Z"/></g><g fill="#F3EDE0"><path d="M120 300L214 246L184 316Z"/><path d="M214 246L320 206L242 284Z"/></g><g fill="#E88D67"><path d="M150 500L228 456L204 514Z"/><path d="M228 456L318 424L252 488Z"/></g>
      <text x="48" y="84" ${T} font-size="36" fill="#F3EDE0">Les Oiseaux</text><text x="48" y="130" ${T} font-size="36" fill="#F3EDE0">de Santorre</text><text x="48" y="556" ${S} font-size="19" fill="#F3EDE0">Mila Revane</text>`),
  },
  {
    id: 'geometrie-du-silence', titre: 'Géométrie du silence', auteur: 'Paul Estèbe', annee: 1997, genre: 'Essai', moyenne: 4.0, votes: 6, plat: '#D8D2C4',
    image: svg(`<rect width="400" height="600" fill="#F3F0E8"/><g fill="none" stroke="#2B2B2B" stroke-width="15"><path d="M48 500A152 152 0 0 1 352 500"/><path d="M88 500A112 112 0 0 1 312 500"/><path d="M128 500A72 72 0 0 1 272 500"/></g><circle cx="200" cy="482" r="19" fill="#2F6BD8"/>
      <text x="48" y="84" ${T} font-size="38" fill="#2B2B2B">Géométrie</text><text x="48" y="130" ${T} font-size="38" fill="#2B2B2B">du silence</text><text x="48" y="556" ${S} font-size="19" fill="#2B2B2B">Paul Estèbe</text>`),
  },
  {
    id: 'dernier-jardinier', titre: 'Le Dernier Jardinier', auteur: 'Nora Vasselin', annee: 2018, genre: 'Policier', moyenne: 3.4, votes: 15, plat: '#2F5D43',
    image: svg(`<rect width="400" height="600" fill="#F0B7A4"/><path d="M200 600V236" stroke="#2F5D43" stroke-width="9"/><g fill="#2F5D43"><path d="M200 326C120 326 82 272 76 214C152 218 200 256 200 326Z"/><path d="M200 392C284 392 322 336 328 276C250 280 200 322 200 392Z"/><path d="M200 484C118 484 78 428 72 368C150 372 200 412 200 484Z"/></g><circle cx="200" cy="220" r="31" fill="#C7372F"/>
      <text x="48" y="78" ${T} font-size="36" fill="#2F5D43">Le Dernier</text><text x="48" y="122" ${T} font-size="36" fill="#2F5D43">Jardinier</text><text x="226" y="556" ${S} font-size="19" fill="#2F5D43">Nora Vasselin</text>`),
  },
  // Sans couverture : le livre uni est généré à partir du titre et de l'auteur.
  { id: 'petite-histoire-des-cartes', titre: 'Petite histoire des cartes', auteur: 'Émile Daucourt', annee: 1986, genre: 'Histoire', moyenne: 4.1, votes: 4, plat: '#6A4A5E', image: null },
];
