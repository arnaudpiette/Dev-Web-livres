# Mon Vieux Grimoire

Un carnet de lecture. On cherche un livre, il s'ouvre, et sa page de droite est à soi : à lire, en cours ou lu, une note, une date, quelques lignes.

![Un livre ouvert, avec ma note et mon texte](docs/captures/livre-ouvert-ordinateur.jpg)

Ce projet est parti du projet 6 du parcours Développeur web d'OpenClassrooms, dont l'état d'origine est conservé sous le tag `v1-openclassrooms`. L'interface, l'animation et l'API ont été refaites ensuite.

| Le catalogue | Mon grimoire |
| --- | --- |
| ![Le catalogue](docs/captures/catalogue-ordinateur.jpg) | ![Mon grimoire](docs/captures/grimoire-ordinateur.jpg) |

## Ce qu'il fait

- **Le livre s'ouvre depuis la grille.** La couverture quitte sa place, pivote et laisse voir les pages. L'animation s'inverse à tout moment, et chaque livre a sa propre adresse.
- **La page s'enregistre seule.** Une note ou un texte commencé sans compte est repris après la connexion. Une session expirée ou une panne de réseau ne fait rien perdre.
- **Le grimoire se trie** par date de lecture, auteur, année de parution, genre ou étoiles.
- **Un livre en amène un autre.** Sous un livre ouvert depuis le grimoire viennent les autres titres de son auteur, ceux de la même série d'abord, à ajouter en un geste.
- **Les pages sont privées.** Le serveur ne les donne qu'à leur auteur. Seule la moyenne des notes est publique.
- **Un livre se partage.** Le bouton « Partager » copie son lien, ou ouvre le partage du téléphone. Notes et textes personnels n'y figurent jamais.
- **L'ajout est rapide.** On tape un titre, Open Library ou la BnF propose le livre, et un doublon est signalé avant d'être créé.
- **Un compte démo** s'ouvre en un clic. Ce qu'on y ajoute reste invisible pour les autres, et il est remis en état chaque jour.

## Essayer sur son ordinateur

Il faut Node.js 22 ou plus. Aucune base ni aucun compte externe n'est nécessaire : cette commande crée une base temporaire remplie d'exemples, effacée à l'arrêt.

```bash
cd backend && npm install && npm run dev:local
```

Dans un second terminal :

```bash
cd frontend && npm install && npm run dev
```

Le site est sur http://localhost:5173. Le premier lancement télécharge MongoDB, ce qui prend un moment.

## Utiliser une vraie base

1. Copier `backend/.env.example` en `backend/.env` et le compléter. Chaque réglage y est expliqué.
2. Remplir la base avec le catalogue de départ et le compte démo :

   ```bash
   cd backend && npm run demo
   ```

   La commande peut être relancée : elle garde les livres présents, reprend les couvertures manquantes et remet le compte démo en état.
3. Démarrer l'API avec `npm start`.

Le serveur lit `DATABASE_URI`, et non `MONGODB_URI` comme la première version, pour ne jamais écrire dans l'ancienne base.

Pour construire le site, `VITE_API_URL` et `VITE_SITE_URL` sont nécessaires (voir `frontend/.env.example`), puis `npm run build`.

## Mettre en ligne

Le site est en ligne : https://arnaudpiette.github.io/Dev-Web-livres/ (GitHub Pages) et https://mon-vieux-grimoire-carnet.vercel.app (Vercel). L'API est sur Render. La marche à suivre est dans [docs/MISE-EN-LIGNE.md](docs/MISE-EN-LIGNE.md).

## Vérifier

```bash
cd backend && npm test
```

```bash
cd frontend && npm run lint && npm test
```

Les tests du serveur utilisent une base en mémoire et ne joignent aucun service extérieur.

## Comment c'est fait

- **Site** (`frontend/`) : React, React Router et Vite. L'animation utilise l'API Web Animations et la 3D du CSS, sans bibliothèque.
- **API** (`backend/`) : Express et MongoDB. Les couvertures sont allégées par sharp, puis rangées sur Cloudinary.
- **`prototype/`** : la première maquette de l'animation, sans React.

Quelques choix :

- La moyenne est recalculée par la base dans la même opération que la note, pour que deux notes simultanées ne se perdent pas.
- Seul un numéro de couverture Open Library est accepté, jamais une adresse d'image. Le serveur ne suit que les redirections vers `openlibrary.org` et `archive.org`.
- Si l'on demande moins d'animations dans son système, le livre apparaît sans voler.

## Crédits

Informations et couvertures : [Open Library](https://openlibrary.org). Informations et couvertures complémentaires : [Bibliothèque nationale de France](https://catalogue.bnf.fr), sous Licence Ouverte, récupérées le jour de l'ajout du livre. Séries : [Wikidata](https://www.wikidata.org), domaine public. Les couvertures appartiennent à leurs éditeurs. Typographies : Young Serif et Onest, libres de droits. Extraits de l’ouverture : Proust, Voltaire, Flaubert, Verne et Zola, domaine public.
