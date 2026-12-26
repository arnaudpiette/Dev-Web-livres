import { livres } from './livres.js';
import { creerMouvement } from './mouvement.js';

const $ = (sel, racine = document) => racine.querySelector(sel);
const page = $('#page');
const grille = $('#grille');
const colonne = window.matchMedia('(max-width: 699px), (max-height: 519px)');
const prefereCalme = window.matchMedia('(prefers-reduced-motion: reduce)');
const calme = () => prefereCalme.matches || $('#reduit').checked;

const ETOILE = 'M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z';
const etoile = (pleine) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${pleine ? 'plein' : 'vide'}"><path d="${ETOILE}"/></svg>`;
const virgule = (n) => n.toFixed(1).replace('.', ',');
const aujourdhui = () => new Date().toLocaleDateString('sv-SE');

// Données d'exemple gardées en mémoire, perdues au rechargement.
const pages = {
  'maree-basse': { etat: 'en-cours' },
  'hiver-sans-horloge': { etat: 'lu', note: 4, date: '2026-11-08', texte: 'Lu en deux soirs. La maison du col est le vrai personnage du livre.' },
};

const face = (l) => (l.image
  ? `<span class="face">${l.image}</span>`
  : `<span class="face"><span class="uni"><b>${l.titre}</b><i>${l.auteur}</i></span></span>`);

/* ---------- Grille ---------- */
grille.innerHTML = livres.map((l) => `
  <li><a class="fiche" href="#/livre/${l.id}" data-id="${l.id}" style="--plat:${l.plat}" aria-label="${l.titre}, ${l.auteur}, ${virgule(l.moyenne)} sur 5">
    <span class="objet" aria-hidden="true"><span class="leve"><span class="ombre ombre-repos"></span><span class="ombre ombre-haute"></span>${face(l)}</span></span>
    <span class="legende"><b>${l.titre}</b><span>${l.auteur}</span><span>${virgule(l.moyenne)} / 5</span></span>
  </a></li>`).join('');

/* ---------- Ma page ---------- */
function creerMaPage(l) {
  const donnees = (pages[l.id] ??= {});
  const el = document.createElement('section');
  el.className = 'mapage';
  el.setAttribute('aria-label', 'Ma page');
  const etats = [['a-lire', 'À lire'], ['en-cours', 'En cours'], ['lu', 'Lu']];
  el.innerHTML = `
    <h3 data-entree>Ma page</h3>
    <fieldset data-entree><legend class="sr-only">État de lecture</legend><div class="etats">
      ${etats.map(([v, t]) => `<label><input type="radio" name="etat" value="${v}" ${donnees.etat === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}
    </div></fieldset>
    <div class="lecture" data-entree ${donnees.etat === 'lu' ? '' : 'hidden'}>
      <fieldset><legend>Ma note</legend><div class="note">
        ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="note" value="${n}" aria-label="${n} sur 5" ${donnees.note === n ? 'checked' : ''}>${etoile(n <= (donnees.note ?? 0))}</label>`).join('')}
      </div></fieldset>
      <label class="champ"><span>Lu le</span><input type="date" name="date" max="${aujourdhui()}" value="${donnees.date ?? ''}"></label>
      <label class="champ"><span>Quelques lignes</span><textarea name="texte"></textarea></label>
    </div>
    <p class="statut" role="status"></p>`;
  $('textarea', el).value = donnees.texte ?? '';

  let minuterie;
  const confirmer = () => {
    clearTimeout(minuterie);
    $('.statut', el).textContent = '';
    minuterie = setTimeout(() => { $('.statut', el).textContent = 'Enregistré'; }, 500);
  };
  el.addEventListener('input', ({ target }) => {
    if (target.name === 'etat') {
      donnees.etat = target.value;
      const lecture = $('.lecture', el);
      const montrer = target.value === 'lu';
      if (montrer && lecture.hidden) {
        lecture.hidden = false;
        if (!donnees.date) { donnees.date = aujourdhui(); $('[name=date]', el).value = donnees.date; }
        lecture.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
      } else if (!montrer) lecture.hidden = true;
    } else if (target.name === 'note') {
      donnees.note = Number(target.value);
      el.querySelectorAll('.note svg').forEach((s, i) => s.setAttribute('class', i < donnees.note ? 'plein' : 'vide'));
    } else donnees[target.name] = target.value;
    confirmer();
  });
  return el;
}

/* ---------- Livre ouvert ---------- */
const scenes = new Map();
let actif = null;

function creerScene(l) {
  const fiche = $(`[data-id="${l.id}"]`);
  const objet = $('.objet', fiche);
  const scene = document.createElement('div');
  scene.className = 'scene';
  scene.tabIndex = -1;
  scene.setAttribute('role', 'dialog');
  scene.setAttribute('aria-modal', 'true');
  scene.setAttribute('aria-label', `${l.titre}, livre ouvert`);
  scene.style.setProperty('--plat', l.plat);
  scene.innerHTML = `
    <div class="voile"></div>
    <button class="fermer" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>Fermer</button>
    <div class="plateau">
      <div class="volume"><div class="glisse">
        <div class="ombre ombre-repos"></div><div class="ombre ombre-ouverte"></div><div class="ombre-gauche"></div>
        <div class="dos"></div><div class="feuille"><div class="penombre"></div></div>
        <div class="couverture">${face(l)}
          <div class="garde"><div class="garde-papier"><div class="infos">
            <h2 data-entree>${l.titre}</h2>
            <p class="auteur" data-entree>${l.auteur}</p>
            <p class="detail" data-entree>${l.annee}, ${l.genre.toLowerCase()}</p>
            <div class="moyenne"><div class="etoiles" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => etoile(n <= Math.round(l.moyenne))).join('')}</div>
            <p data-entree>${virgule(l.moyenne)} sur ${l.votes} notes</p></div>
          </div></div></div>
        </div>
      </div></div>
    </div>`;
  $('.face', scene).setAttribute('aria-hidden', 'true');
  const maPage = creerMaPage(l);
  const geo = {};

  function placer() {
    const vw = scene.clientWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const enColonne = colonne.matches;
    let largeur;
    if (enColonne) {
      largeur = Math.min(Math.max(300, Math.min(vh * 0.5, 440)) / 1.5, vw * 0.74);
      geo.y = 64;
      geo.x = vw > largeur * 2 + 40 ? vw / 2 : 20 + largeur;
    } else {
      largeur = Math.min((Math.min(vh * 0.78, 690)) / 1.5, (vw - 96) / 2);
      geo.y = (vh - largeur * 1.5) / 2;
      geo.x = vw / 2;
    }
    geo.largeur = largeur;
    geo.glissement = (vw - largeur) / 2 - geo.x;
    scene.style.setProperty('--l', `${largeur}px`);
    scene.style.setProperty('--x', `${geo.x}px`);
    scene.style.setProperty('--y', `${geo.y}px`);
    scene.classList.toggle('colonne', enColonne);

    let panneau = $('.panneau', scene);
    if (enColonne) {
      if (!panneau) { panneau = document.createElement('div'); panneau.className = 'panneau'; $('.plateau', scene).append(panneau); }
      panneau.append(maPage);
    } else {
      $('.feuille', scene).append(maPage);
      panneau?.remove();
    }
  }

  document.body.append(scene);
  placer();

  const refs = {
    scene,
    ...Object.fromEntries(['voile', 'volume', 'glisse', 'couverture', 'penombre', 'fermer'].map((c) => [c, $(`.${c}`, scene)])),
    ombreRepos: $('.ombre-repos', scene),
    ombreOuverte: $('.ombre-ouverte', scene),
    ombreGauche: $('.ombre-gauche', scene),
    etoiles: [...scene.querySelectorAll('.etoiles svg')],
    get panneau() { return $('.panneau', scene); },
    get entrees() { return [...scene.querySelectorAll(colonne.matches ? '.infos [data-entree]' : '[data-entree]')].filter((el) => !el.hidden); },
  };

  const mouvement = creerMouvement({
    refs,
    calme,
    facteur: () => ($('#ralenti').checked ? 5 : 1),
    mesurer: () => ({ ...geo, defilement: scene.scrollTop, depart: (fiche.classList.contains('absent') ? objet : $('.leve', objet)).getBoundingClientRect() }),
    surFerme() {
      retirer();
      fiche.classList.remove('absent');
      scenes.delete(l.id);
      if (!scenes.size) document.documentElement.classList.remove('verrou');
    },
  });

  // Sur mobile, la barre d'adresse change la hauteur au défilement : on ne suit que la largeur.
  let dernier = window.innerWidth;
  function auRedimensionnement() {
    if (colonne.matches && scene.classList.contains('colonne') && window.innerWidth === dernier) return;
    dernier = window.innerWidth;
    placer();
  }
  window.addEventListener('resize', auRedimensionnement);
  function retirer() {
    scene.remove();
    window.removeEventListener('resize', auRedimensionnement);
  }

  scene.addEventListener('click', ({ target }) => {
    if (target.closest('.fermer') || !target.closest('.volume, .mapage')) demanderFermeture();
  });
  scene.addEventListener('keydown', (e) => pieger(e, scene));

  return { id: l.id, scene, fiche, mouvement, retirer };
}

// Garde la tabulation dans le livre ouvert.
function pieger(e, scene) {
  if (e.key !== 'Tab') return;
  const cibles = [...scene.querySelectorAll('button, input, textarea, a[href]')].filter((el) => {
    if (!el.getClientRects().length) return false;
    if (el.type !== 'radio') return true;
    const groupe = [...scene.querySelectorAll(`input[name="${el.name}"]`)];
    return el === (groupe.find((r) => r.checked) ?? groupe[0]);
  });
  const premier = cibles[0];
  const dernier = cibles.at(-1);
  const courant = document.activeElement;
  if (e.shiftKey && (courant === premier || courant === scene)) { e.preventDefault(); dernier.focus(); }
  if (!e.shiftKey && courant === dernier) { e.preventDefault(); premier.focus(); }
}

function ouvrir(id, { direct = false } = {}) {
  if (actif?.id === id) return;
  if (actif) fermer();
  const l = livres.find((x) => x.id === id);
  if (!l) return;
  const existante = scenes.get(id);
  const s = existante ?? creerScene(l);
  scenes.set(id, s);
  actif = s;
  if (direct) s.fiche.scrollIntoView({ block: 'center' });
  s.scene.classList.remove('ferme');
  s.mouvement.ouvrir(); // mesure le livre là où il est, survol compris
  if (!calme()) s.fiche.classList.add('absent');
  document.documentElement.classList.add('verrou');
  page.inert = true;
  s.scene.focus({ preventScroll: true });
}

function fermer() {
  if (!actif) return;
  const s = actif;
  actif = null;
  if (s.mouvement.enCours) s.scene.scrollTop = 0;
  s.scene.classList.add('ferme');
  s.mouvement.fermer();
  page.inert = false;
  s.fiche.focus({ preventScroll: true });
}

/* ---------- URL : elle change à l'ouverture, Retour ferme ---------- */
const idDansUrl = () => window.location.hash.match(/^#\/livre\/([\w-]+)$/)?.[1] ?? null;
let empile = false; // vrai si l'ouverture vient d'ici, et non d'un lien direct
let retourAttendu = false;

function demanderOuverture(id) {
  if (retourAttendu) { window.addEventListener('popstate', () => demanderOuverture(id), { once: true }); return; }
  window.history.pushState({ livre: id }, '', `#/livre/${id}`);
  empile = true;
  ouvrir(id);
}

function demanderFermeture() {
  if (!actif) return;
  fermer();
  if (empile) { empile = false; retourAttendu = true; window.history.back(); } else window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

window.addEventListener('popstate', () => {
  retourAttendu = false;
  const id = idDansUrl();
  if (id) { empile = Boolean(window.history.state?.livre); ouvrir(id); } else { empile = false; fermer(); }
});

grille.addEventListener('click', (e) => {
  const fiche = e.target.closest('.fiche');
  if (!fiche || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  demanderOuverture(fiche.dataset.id);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') demanderFermeture(); });

const majCalme = () => document.documentElement.classList.toggle('calme', calme());
prefereCalme.addEventListener('change', majCalme);
$('#reduit').addEventListener('change', majCalme);
majCalme();

// La première ouverture coûte plus cher que les suivantes : on construit un livre
// à blanc, invisible, pendant que la page est au repos.
function prechauffer() {
  if (scenes.size) return;
  const essai = creerScene(livres[0]);
  essai.scene.style.visibility = 'hidden';
  essai.scene.getBoundingClientRect();
  requestAnimationFrame(() => essai.retirer());
}
document.fonts.ready.then(() => {
  if ('requestIdleCallback' in window) requestIdleCallback(prechauffer, { timeout: 1500 });
  else setTimeout(prechauffer, 300);
});

if (idDansUrl()) document.fonts.ready.then(() => ouvrir(idDansUrl(), { direct: true }));
