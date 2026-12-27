# Mettre en ligne

Le site va sur Vercel, l'API sur Render, la base sur MongoDB Atlas et les couvertures sur Cloudinary. Suivez l'ordre : chaque étape donne une adresse utile à la suivante.

En ligne depuis le 26 décembre 2026 :

- site : https://mon-vieux-grimoire-carnet.vercel.app
- le même site sur GitHub Pages : https://arnaudpiette.github.io/Dev-Web-livres/
- API : https://mon-vieux-grimoire-api-lcr8.onrender.com

Les clés se collent seulement dans `backend/.env` et dans les tableaux de bord, jamais dans le code, un message ou une capture.

## 1. La base, sur Atlas

La base de la première version n'est pas touchée.

1. **Database Access > Add New Database User.** Créez un utilisateur réservé à la refonte, par exemple `grimoire-refonte`, avec un mot de passe généré. Dans **Specific Privileges**, donnez-lui `readWrite` sur la base `grimoire-refonte` seulement. Il ne pourra pas atteindre l'ancienne base, même en cas d'erreur.
2. **Network Access.** Ajoutez votre adresse actuelle, pour l'étape 3. Celles de Render s'ajoutent à l'étape 4.
3. **Clusters > Connect > Drivers.** Copiez l'adresse, mettez-y l'utilisateur et le mot de passe, puis **ajoutez le nom de la base avant le `?`** :

   ```
   mongodb+srv://UTILISATEUR:MOT_DE_PASSE@SERVEUR.mongodb.net/grimoire-refonte?retryWrites=true
   ```

Si le mot de passe contient un caractère spécial, il s'écrit sous sa forme codée : `@` devient `%40`.

La base se crée seule au premier enregistrement. Sans nom de base, ou avec celui de l'ancienne, le serveur refuse de démarrer.

## 2. Les couvertures, sur Cloudinary

Dans **Settings > API Keys**, copiez l'adresse `cloudinary://CLE:SECRET@NOM`. Ne gardez que la partie qui commence par `cloudinary://`.

## 3. Remplir la base, depuis votre ordinateur

Dans `backend/.env`, ajoutez `DATABASE_URI` et `CLOUDINARY_URL`, puis :

```bash
cd backend && npm run demo
```

La réponse attendue : 84 livres ajoutés et un compte démo prêt, avec 13 lectures. Si des couvertures n'ont pas pu être copiées, relancez la commande plus tard.

## 4. L'API, sur Render

Le code doit d'abord être sur GitHub.

1. **New > Blueprint**, puis choisissez le dépôt, ou collez son adresse publique. Render lit `render.yaml`.
2. Renseignez les trois valeurs demandées :
   - `DATABASE_URI` : la même qu'à l'étape 3.
   - `CLOUDINARY_URL` : la même qu'à l'étape 3.
   - `CORS_ORIGINS` : l'adresse prévue du site, par exemple `https://mon-vieux-grimoire-carnet.vercel.app`. Elle se corrige à l'étape 6.

   `JWT_SECRET` est créé par Render.
3. Dans le service, ouvrez **Connect > Outbound** et ajoutez les plages d'adresses affichées dans **Network Access** d'Atlas. Si le premier démarrage a échoué faute de cet accès, relancez-le avec **Manual Deploy**.
4. Ouvrez `https://ADRESSE-DE-L-API/api/sante` : la réponse doit être `{"ok":true}`.

Les mises à jour suivantes se lancent à la main, avec **Manual Deploy**.

## 5. Le site, sur Vercel

1. **Add New > Project**, puis choisissez le dépôt.
2. **Root Directory : `frontend`.** Le reste est lu dans `vercel.json`.
3. Ajoutez deux variables, sans barre finale :
   - `VITE_API_URL` : l'adresse de l'API sur Render.
   - `VITE_SITE_URL` : l'adresse prévue du site.
4. Lancez le déploiement.

Le projet actuel n'est pas relié à GitHub : un envoi sur GitHub ne met donc pas le site à jour. Il se publie depuis la racine du dépôt, sur `main`, sans modification en attente :

```bash
vercel link --project mon-vieux-grimoire-carnet
vercel deploy --prod
```

Si le projet est un jour relié à GitHub, chaque envoi sur la branche principale mettra le site à jour. Les autres branches créent des aperçus, mais l'API les refuse : elle n'accepte que l'adresse du site.

## 6. Accorder les adresses

Si Vercel a donné une autre adresse que prévu :

- sur Render, corrigez `CORS_ORIGINS` ;
- sur Vercel, corrigez `VITE_SITE_URL`, puis redéployez : ces valeurs sont inscrites dans le site à sa construction.

## 7. Vérifier

- L'accueil montre le catalogue et ses couvertures.
- « Essayer avec le compte démo » ouvre un grimoire rempli.
- Un nouveau compte peut noter un livre, écrire quelques lignes et les retrouver après rechargement.
- Un livre ajouté avec une image garde sa couverture après un redémarrage de l'API.
- L'adresse d'un livre, ouverte dans un nouvel onglet, affiche ce livre.

## La veille de Render

En offre gratuite, l'API s'endort après 15 minutes sans visite et met environ une minute à revenir. Le visiteur n'attend pas pour voir les livres : le site embarque une copie du catalogue public, prise à sa construction, et la montre si l'API n'a pas répondu en 0,6 seconde. Recherche, filtres et ouverture d'un livre fonctionnent sur cette copie, puis l'API prend le relais.

- La copie date de la dernière publication : un livre ajouté depuis n'apparaît qu'une fois l'API réveillée. Republiez le site après un gros ajout.
- À la construction, l'API doit répondre (jusqu'à 100 secondes). Sinon le site se construit sans copie, avec un avertissement.
- Se connecter, ouvrir le compte démo ou « Mon grimoire » demande toujours l'API : le site prévient au bout de 4 secondes.

Pour supprimer aussi cette attente :

- **Offre payante de Render :** l'API ne s'endort plus. C'est le plus sûr quand le portfolio circule.
- **Appel régulier :** un service de surveillance appelle `/api/sante` toutes les 10 minutes. Cela consomme jusqu'à 744 des 750 heures gratuites du mois, partagées entre toutes les API gratuites du même espace Render.

Atlas met aussi une base gratuite en pause après 30 jours sans connexion. Elle se relance depuis son tableau de bord.

## Revenir en arrière

Render et Vercel gardent les versions précédentes et permettent d'y revenir (**Rollback** et **Instant Rollback**). Le code d'origine reste sous le tag `v1-openclassrooms`.

## Le référencement

La construction lit le catalogue public et écrit une page par livre (titre, description, image de partage, données structurées), `sitemap.xml` et `robots.txt`. Elles datent donc de la dernière publication. Les pages privées, la connexion et les adresses inconnues demandent à ne pas être référencées.

Pour que Google découvre le site plus vite, ajoutez-le dans [Google Search Console](https://search.google.com/search-console) et donnez-lui l'adresse de `sitemap.xml`.

## Le site sur GitHub Pages

GitHub publie la branche `gh-pages`, qui ne contient que le site construit. Pour la mettre à jour :

```bash
cd frontend
VITE_API_URL=https://mon-vieux-grimoire-api-lcr8.onrender.com VITE_SITE_URL=https://arnaudpiette.github.io/Dev-Web-livres VITE_CANONICAL_URL=https://mon-vieux-grimoire-carnet.vercel.app npm run build -- --outDir /tmp/grimoire-pages --emptyOutDir
cd /tmp/grimoire-pages && git init -q -b gh-pages && git add -A && git commit -q -m "Publish site"
git push -f https://github.com/arnaudpiette/Dev-Web-livres.git gh-pages
```

- `CORS_ORIGINS`, dans Render, doit contenir aussi `https://arnaudpiette.github.io` (sans le nom du dépôt), séparé de l'autre adresse par une virgule.
- Les livres du catalogue ont chacun leur page. Pour les autres liens directs, comme `/grimoire`, GitHub répond 404 mais affiche quand même la bonne page grâce à `404.html`.
- `VITE_CANONICAL_URL` indique aux moteurs de recherche que l'adresse Vercel est l'officielle : sans elle, les deux sites se feraient concurrence.
