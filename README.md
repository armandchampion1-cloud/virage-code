# Virage — réviser le code, à son rythme

**Virage** est une petite application web progressive (PWA), en français, conçue pour réviser les notions du code de la route dans une interface mobile-first. Elle fonctionne sans installation de dépendances ni étape de compilation.

> **Important — contenu pédagogique de démonstration :** les questions et explications fournies sont des exemples de prototype. Elles ne sont ni exhaustives ni garanties conformes à l’examen officiel. Les règles peuvent évoluer. Avant toute diffusion ou usage pédagogique, faites vérifier et actualiser chaque question à partir de sources officielles françaises en vigueur. Cette application ne remplace ni les supports officiels ni une formation.
>
> **Sécurité :** utilisez Virage uniquement à l’arrêt, dans un endroit sûr. Ne répondez jamais aux questions en conduisant.

## Fonctionnalités

- Diagnostic adaptatif qui privilégie les thèmes peu explorés ou les moins bien réussis.
- Révision libre, révision par thème, carnet des erreurs et examen blanc chronométré (8 minutes, 10 questions).
- Explication après chaque réponse et progression par thème.
- XP, badges et thème nuit à débloquer ; le son est facultatif et désactivé par défaut.
- Sauvegarde locale dans le navigateur (`localStorage`) : pas de compte, pas d’envoi de données.
- PWA installable, avec cache hors ligne après la première visite sur un serveur compatible.
- Contrôles clavier, libellés accessibles et prise en compte de `prefers-reduced-motion`.

## Lancer en local

Depuis ce dossier, lancez un serveur statique avec Python :

```sh
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur. Un serveur local est nécessaire pour le service worker et l’expérience PWA hors ligne ; ouvrir directement `index.html` permet de jouer, mais sans service worker.

Aucune dépendance externe, compilation ou compte tiers n’est requis.

## Publier sur GitHub

1. Créez un dépôt GitHub vide, par exemple `virage-code`.
2. Dans ce dossier, initialisez et poussez le dépôt :

```sh
git init
git add .
git commit -m "Créer Virage, jeu de révision du code"
git branch -M main
git remote add origin <ADRESSE_DU_DEPOT_GITHUB>
git push -u origin main
```

Remplacez `<ADRESSE_DU_DEPOT_GITHUB>` par l’adresse de votre propre dépôt. Ne publiez aucune donnée personnelle. Les progrès enregistrés dans un navigateur restent locaux et ne sont pas inclus dans le dépôt.

## Déployer avec GitHub Pages

1. Sur GitHub, ouvrez **Settings → Pages** pour ce dépôt.
2. Choisissez **Deploy from a branch**, la branche `main` et le dossier `/(root)`, puis enregistrez.
3. Attendez la fin du déploiement indiqué dans l’onglet **Actions** ; l’adresse du site apparaîtra dans **Settings → Pages**.

Le projet est servi depuis la racine et utilise des chemins relatifs, ce qui convient à un dépôt de projet GitHub Pages. Servez toujours la version publiée en HTTPS pour l’installation et le service worker. Après une mise à jour importante, le cache de base est renouvelé au chargement suivant.

## Personnaliser les questions

Éditez `questions.js`. Chaque question possède un identifiant stable, un thème correspondant à `VIRAGE_TOPICS`, une situation, trois propositions, l’index `correct` (commence à zéro) et une explication. Vérifiez les réponses et leur formulation auprès de sources officielles actualisées avant usage réel. Évitez les formulations ambiguës et indiquez la date de vérification dans vos propres processus éditoriaux.

## Données et confidentialité

Les statistiques, XP, thèmes et erreurs sont conservés dans le stockage local du navigateur. Le projet ne comporte aucun suivi, publicité, réseau externe ou collecte à distance. Effacer les données du navigateur efface aussi la progression.

## Licence

MIT — voir [`LICENSE`](LICENSE).
