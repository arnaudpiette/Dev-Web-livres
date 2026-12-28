// Textes légaux. Sert à l'affichage et à la construction du site. À relire à chaque changement
// d'hébergeur ou de données enregistrées.
export const EDITEUR = 'Arnaud Piette';
export const MISE_A_JOUR = '27 décembre 2026';
/** Le formulaire s'ouvre depuis ce bouton du portfolio, sans adresse propre : le lien y amène directement. */
export const CONTACT = 'https://arnaudpiette.com/dev#:~:text=Me%20contacter';

const contact = { lien: CONTACT, texte: 'formulaire de contact' };

export const INFORMATIONS = [
  {
    chemin: '/mentions-legales',
    titre: 'Mentions légales',
    description: 'Qui édite et héberge Mon Vieux Grimoire, et à qui appartiennent les couvertures.',
    parties: [
      ['Éditeur', [
        `Mon Vieux Grimoire est un site personnel et gratuit, édité par ${EDITEUR}, qui en est aussi responsable de la publication. Il ne vend rien et n’affiche aucune publicité.`,
        ['Pour écrire à l’éditeur, utilisez le ', contact, ' de son portfolio (bouton « Me contacter »).'],
        'Le site est né d’un projet de formation OpenClassrooms, repris ensuite comme projet personnel.',
      ]],
      ['Hébergement', [
        'Site : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis (vercel.com).',
        'Copie du site : GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis (github.com).',
        'Serveur de données : Render Services, Inc., 525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis (render.com). Ce serveur est situé à Francfort, en Allemagne.',
      ]],
      ['Couvertures et textes', [
        'Les couvertures appartiennent à leurs éditeurs et à leurs auteurs. Elles servent seulement à reconnaître les livres.',
        ['Les informations sur les livres et une partie des couvertures viennent d’', { lien: 'https://openlibrary.org', texte: 'Open Library' }, ' et de la ', { lien: 'https://catalogue.bnf.fr', texte: 'Bibliothèque nationale de France' }, ', sous Licence Ouverte. Elles sont récupérées le jour où le livre est ajouté. Les séries viennent de ', { lien: 'https://www.wikidata.org', texte: 'Wikidata' }, '.'],
        ['Vous détenez des droits sur une image et souhaitez son retrait ? Dites-le avec le ', contact, '.'],
        'Les extraits visibles à l’ouverture du site sont de Proust, Voltaire, Flaubert, Verne et Zola, dans le domaine public.',
      ]],
    ],
  },
  {
    chemin: '/conditions',
    titre: 'Conditions d’utilisation',
    description: 'Les règles pour utiliser Mon Vieux Grimoire : compte, contenus, livres ajoutés au catalogue.',
    parties: [
      ['Le service', [
        'Mon Vieux Grimoire permet de parcourir un catalogue de livres, de les noter et de tenir un carnet de lecture privé. Il est gratuit. L’utiliser, c’est accepter ces conditions.',
      ]],
      ['Votre compte', [
        'Un compte demande une adresse e-mail et un mot de passe. Gardez ce mot de passe pour vous, et choisissez-en un que vous n’utilisez pas ailleurs.',
        'Si vous avez moins de 15 ans, demandez l’accord d’un parent avant de créer un compte.',
        'Le compte démo est partagé par tous les visiteurs, et ses données sont remises à zéro régulièrement. N’y écrivez rien de personnel.',
      ]],
      ['Ce qui est public, ce qui est privé', [
        'Un livre que vous ajoutez au catalogue est visible par tous, sans votre nom. Votre note compte dans la moyenne du livre, sans dire qu’elle vient de vous.',
        'Vos textes, vos dates et l’état de vos lectures ne sont montrés à aucun autre utilisateur.',
      ]],
      ['Vos ajouts', [
        'N’ajoutez que de vrais livres, avec des informations exactes et une image que vous avez le droit d’utiliser. Les contenus illicites, injurieux ou sans rapport avec un livre sont interdits.',
        'L’éditeur peut corriger ou retirer un livre, et fermer un compte qui ne respecte pas ces règles.',
      ]],
      ['Disponibilité', [
        'Le site est un projet personnel, proposé tel quel. Il peut être lent, s’interrompre ou s’arrêter. Gardez une copie des textes auxquels vous tenez.',
      ]],
      ['Droit applicable', [
        ['Ces conditions suivent le droit français. En cas de problème, passez d’abord par le ', contact, '.'],
      ]],
    ],
  },
  {
    chemin: '/confidentialite',
    titre: 'Vie privée',
    description: 'Les données que Mon Vieux Grimoire enregistre, pourquoi, où elles sont gardées et comment les supprimer.',
    parties: [
      ['En bref', [
        'Pas de publicité, pas de mesure d’audience, pas de revente de données, aucun cookie. C’est pourquoi le site ne vous montre pas de bandeau.',
        ['Le responsable de vos données est ', `${EDITEUR}. Pour toute question, utilisez le `, contact, ' de son portfolio. Votre message lui est transmis par le service FormSubmit.'],
      ]],
      ['Ce qui est enregistré', [
        'Sans compte, le site n’enregistre rien sur vous.',
        'Avec un compte : votre adresse e-mail, votre mot de passe sous une forme chiffrée qui ne permet pas de le relire, les livres que vous ajoutez, vos notes, et les pages de votre carnet (état, date et texte).',
        'Ces données servent uniquement à faire fonctionner votre carnet, ce que vous demandez en créant un compte.',
        'Votre adresse IP sert à limiter les tentatives de connexion répétées. Le site la garde une heure au plus, en mémoire, pour protéger les comptes.',
      ]],
      ['Dans votre navigateur', [
        'Une fois connecté, votre navigateur garde de quoi vous reconnaître pendant 24 heures. Il garde aussi un texte en cours d’écriture jusqu’à son envoi, ou jusqu’à la fermeture de l’onglet. Rien de cela ne sert à vous suivre.',
      ]],
      ['Qui y a accès', [
        'Vos données ne sont montrées à aucun autre utilisateur. L’éditeur peut y accéder pour faire fonctionner ou réparer le service.',
        'Elles passent par des prestataires techniques : Vercel et GitHub pour le site, Render pour le serveur, MongoDB Atlas pour la base de données et Cloudinary pour les couvertures. Ce sont des sociétés américaines : des données peuvent donc être traitées hors de l’Union européenne, dans le cadre prévu par leurs contrats.',
        'Comme tout hébergeur, ils peuvent noter dans leurs journaux techniques l’adresse IP des visiteurs.',
        'Pour chercher un livre et afficher des couvertures, votre navigateur interroge directement Open Library, la Bibliothèque nationale de France et Cloudinary. Ils reçoivent alors votre adresse IP, et les deux premiers le titre cherché.',
        'Quand vous ouvrez un livre de votre grimoire, votre navigateur demande aussi à Open Library et à Wikidata les autres titres de son auteur. Ils reçoivent votre adresse IP et le nom de l’auteur, jamais vos pages.',
      ]],
      ['Combien de temps', [
        'Vos données sont gardées tant que votre compte existe. Elles sont effacées quand vous demandez sa suppression. Les livres ajoutés au catalogue peuvent y rester, sans lien avec vous.',
      ]],
      ['Vos droits', [
        ['Vous pouvez demander à consulter, corriger, récupérer ou effacer vos données, ou vous opposer à leur utilisation. Faites-le avec le ', contact, ', en indiquant l’adresse de votre compte. Vous aurez une réponse en un mois au plus.'],
        ['Si la réponse ne vous convient pas, vous pouvez saisir la ', { lien: 'https://www.cnil.fr/fr/plaintes', texte: 'CNIL' }, '.'],
      ]],
    ],
  },
];
