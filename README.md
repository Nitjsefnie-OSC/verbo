# Verbo 🦜

[![CI](https://github.com/abdokhaldi679-eng/verbo/actions/workflows/ci.yml/badge.svg)](https://github.com/abdokhaldi679-eng/verbo/actions/workflows/ci.yml)
[![APK Android](https://github.com/abdokhaldi679-eng/verbo/actions/workflows/android-apk.yml/badge.svg)](https://github.com/abdokhaldi679-eng/verbo/actions/workflows/android-apk.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](./LICENSE)

Application **open source** d’apprentissage des langues, inspirée des applications gamifiées
(XP, séries, parcours en unités) mais avec **ton propre contenu**.

Dépôt : [github.com/abdokhaldi679-eng/verbo](https://github.com/abdokhaldi679-eng/verbo)

Démo web : [abdokhaldi679-eng.github.io/verbo](https://abdokhaldi679-eng.github.io/verbo/)

## Télécharger

- **Windows** : [installateur Verbo 0.2.0](https://github.com/abdokhaldi679-eng/verbo/releases/latest/download/Verbo.Setup.0.2.0.exe)
  (l’installateur n’est pas signé, SmartScreen peut avertir)
- **Android** : [APK Verbo 0.2.0](https://github.com/abdokhaldi679-eng/verbo/releases/latest/download/Verbo-0.2.0-android-debug.apk)
  (APK de test, installation hors Play Store)
- **Web / PWA** : [démo en ligne](https://abdokhaldi679-eng.github.io/verbo/)
- **Code source** : [dépôt GitHub](https://github.com/abdokhaldi679-eng/verbo)

Toutes les versions : [releases](https://github.com/abdokhaldi679-eng/verbo/releases).
Feuille de route : [ROADMAP.md](./ROADMAP.md).

Le projet est une **PWA** : une seule base de code, installable sur Windows, Android, iOS et
Linux depuis le navigateur, et utilisable hors-ligne après la première visite. Une
**application Android native** (Capacitor) est également générée à partir du même code.

> Verbo est un projet indépendant, sans aucun lien avec Duolingo. Aucun code, cours, audio
> ou ressource de Duolingo n’est utilisé.

## Fonctionnalités

- **20 langues** : l’utilisateur choisit sa langue maternelle et la langue qu’il veut
  apprendre. Les consignes sont affichées dans la langue maternelle, les réponses dans la
  langue cible.
- **Parcours par unités et leçons** avec déblocage progressif.
- **5 types d’exercices** :
  - choix multiple ;
  - traduction avec banque de mots ;
  - compréhension orale (voix du navigateur) ;
  - association de paires ;
  - saisie libre avec variantes acceptées.
- **Gamification** : XP, objectif quotidien, série de jours, écran de fin de leçon.
- **Statistiques détaillées** : activité des 14 derniers jours, prévisions de révision sur
  7 jours, cartes maîtrisées, oublis, meilleure série et leçons fragiles à rejouer.
- **11 succès** progressifs calculés localement (leçons, séries, XP, révisions, objectif
  quotidien), affichés avec leur progression.
- **Mode sombre** : thème clair, sombre ou synchronisé avec le système, appliqué avant le
  premier rendu et conservé dans la progression.
- **Interface en français ou en anglais** : toute l’interface est traduite ; le contenu des
  cours reste dans la langue maternelle choisie (les cours générés pour un natif anglophone
  ont des titres et consignes en anglais).
- **Répétition espacée** : chaque exercice a une échéance calculée à partir de tes réussites
  et de tes erreurs ; l’onglet Réviser propose les exercices dus.
- **Import / export de progression** : export JSON en un clic, import contrôlé (version,
  structure, taille maximale de 5 Mo) qui n’écrase jamais la progression avec un fichier
  invalide.
- **Voix et vitesse de lecture** : voix du navigateur, réglage lent / normal / rapide.
- **100 % local** : aucune donnée n’est envoyée à un serveur. Dans le navigateur, la
  progression utilise `localStorage` ; dans l’application Windows, elle est **chiffrée par
  Windows (DPAPI)** dans `%APPDATA%\Verbo\progress.enc`.
- **Hors-ligne** : service worker généré par `vite-plugin-pwa`.
- **Accessibilité** : lien d’évitement, navigation clavier (touches 1 à 4 pour choisir,
  Entrée pour vérifier), libellés ARIA, respect de `prefers-reduced-motion` et thème sombre
  à contraste élevé.

## Démarrage

Prérequis : Node.js 22+ (testé avec Node 26) et npm.

```bash
npm install
npm run dev        # serveur de développement sur http://localhost:5173
npm run build      # vérification TypeScript + build de production
npm run preview    # prévisualiser le build
npm test           # tests unitaires Vitest (51 tests)
npm run test:e2e   # build + tests de bout en bout Playwright (4 scénarios)
npm run lint       # oxlint
```

Pour les tests Playwright, installe une fois le navigateur : `npx playwright install chromium`.
La CI GitHub lance le lint, les tests unitaires, le build puis les tests e2e sur chaque
push et pull request.

Le build de production est généré dans `dist/`. C’est un site statique : tu peux le déployer
sur GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.

> Pour GitHub Pages sous un sous-chemin, le projet utilise déjà `base: './'` ; vérifie
> simplement `start_url` / `scope` dans `vite.config.ts`.

## Application de bureau Windows

Verbo est aussi empaqueté avec **Electron** : la même base de code devient une application
Windows autonome, sans navigateur visible.

```bash
npm run desktop     # build + lance l'app desktop
npm run build:win   # build + génère l'installateur Windows
```

Résultat dans `release/` :

- `release/win-unpacked/Verbo.exe` : version portable, à lancer directement ;
- `release/Verbo Setup 0.2.0.exe` : installateur NSIS (choix du dossier, raccourcis bureau
  et menu Démarrer).

L’application charge `dist/index.html` via le protocole interne `app://verbo`, toutes les
ressources sont embarquées : elle fonctionne sans Internet. La progression est stockée dans
`%APPDATA%\Verbo\progress.enc` et chiffrée via `safeStorage` (DPAPI Windows). Le renderer
tourne en sandbox, sans accès à Node.js ; seules trois opérations de stockage validées sont
exposées par le preload. Voir [SECURITY.md](./SECURITY.md).

L’installateur n’est pas signé : Windows SmartScreen peut afficher un avertissement au
premier lancement. Pour une distribution publique, signe l’exécutable avec un certificat
Code Signing.

## Application Android

Le même code web est empaqueté avec **Capacitor** dans une application Android native
(`android/`). L’APK est construit automatiquement par GitHub Actions
(`.github/workflows/android-apk.yml`) et joint aux releases.

```bash
npm run android:sync   # build web + copie des fichiers dans android/
npm run android:open   # ouvre le projet dans Android Studio
```

Pour compiler l’APK en local, il faut **Java 21**, le **SDK Android 36** et Gradle :

```bash
cd android
gradlew assembleDebug        # Windows
./gradlew assembleDebug      # macOS / Linux
```

L’APK est généré dans `android/app/build/outputs/apk/debug/app-debug.apk`.

L’APK publié est une **version de test signée avec la clé de débogage Android** : il
s’installe sur Android 7.0+ (API 24) après avoir autorisé les sources inconnues, mais il
n’est pas destiné au Google Play Store. Une publication Play Store nécessite un bundle
`.aab` signé avec une clé de release conservée hors du dépôt. La progression reste stockée
localement dans le WebView de l’application (`localStorage`), sans envoi à un serveur.

### Audio et exercices d’écoute

Les exercices d’écoute utilisent la synthèse vocale du système (`speechSynthesis`). Sur
Windows, Chromium s’appuie sur les voix installées dans **Paramètres → Heure et langue →
Parole**. Si tu n’entends rien, ajoute une voix anglaise (par exemple *English (United
States)*) et vérifie le périphérique de sortie sélectionné.

## Structure du projet

```
verbo/
├─ electron/
│  ├─ main.cjs              # fenêtre Electron, IPC, coffre DPAPI, durcissement
│  └─ preload.cjs           # bridge contextBridge minimal
├─ build/icon.ico           # icône de l'installateur Windows
├─ public/                  # icônes PWA, favicon
├─ e2e/
│  ├─ lesson-flow.spec.ts   # onboarding, leçon complète, XP, persistance, 5 exercices
│  └─ features.spec.ts      # profil, succès, import, thème, i18n, clavier
├─ src/
│  ├─ components/
│  │  ├─ exercises/         # les 5 vues d’exercices
│  │  ├─ Home.tsx           # parcours, hero, progression
│  │  ├─ LanguageSetup.tsx  # choix langue maternelle / langue apprise
│  │  ├─ LessonPlayer.tsx   # moteur de session, file d’erreurs, raccourcis clavier
│  │  ├─ CompleteScreen.tsx
│  │  ├─ Review.tsx         # exercices dus (répétition espacée)
│  │  ├─ Profile.tsx        # stats, succès, réglages, import/export, langues
│  │  └─ TopBar.tsx
│  ├─ data/
│  │  ├─ course.ts          # parcours complet français → anglais (96 exercices)
│  │  ├─ languages.ts       # catalogue des 20 langues
│  │  ├─ phrasebook.ts      # 20 phrases × 20 langues
│  │  ├─ instructions.ts    # consignes localisées
│  │  ├─ generateCourse.ts  # générateur de module A1
│  │  └─ courses.ts         # sélection du cours selon la paire
│  ├─ lib/
│  │  ├─ progress.tsx       # contexte global, sessions, import, réglages
│  │  ├─ storage.ts         # schéma v1, migration, bornage, import strict
│  │  ├─ history.ts         # activité quotidienne (180 jours)
│  │  ├─ session.ts         # règles pures XP / précision / série / objectif
│  │  ├─ achievements.ts    # 11 succès bilingues
│  │  ├─ i18n.ts            # dictionnaire FR/EN typé
│  │  ├─ useI18n.ts         # hook de traduction
│  │  ├─ theme.ts           # thème clair / sombre / système
│  │  ├─ stats.ts           # séries, dues, prévisions, leçons fragiles
│  │  ├─ srs.ts             # calcul des intervalles de révision
│  │  ├─ audio.ts           # synthèse vocale multilingue et vitesse
│  │  ├─ normalize.ts       # correction des réponses (alphabets non latins)
│  │  ├─ date.ts
│  │  └─ *.test.ts          # tests unitaires Vitest
│  ├─ types.ts
│  ├─ App.tsx
│  └─ styles.css
├─ SECURITY.md              # audit et mesures de sécurité
├─ ROADMAP.md               # feuille de route
├─ vitest.config.ts         # configuration des tests unitaires
├─ playwright.config.ts     # configuration des tests e2e
├─ vite.config.ts           # configuration PWA (manifest + service worker + CSP)
└─ package.json             # scripts web + Electron + electron-builder
```

## Ajouter ou modifier des cours

Le parcours complet français → anglais vit dans `src/data/course.ts`. Les autres paires de
langues sont générées à partir de `src/data/phrasebook.ts` (20 phrases traduites dans les
20 langues) et des consignes de `src/data/instructions.ts`. Pour enrichir le contenu
commun, ajoute des phrases au phrasebook ; pour enrichir le parcours anglais, édite
directement `course.ts`.

Une unité contient des leçons, une leçon contient des exercices. Les identifiants
(`fr-es-a1-l1e1`, `u1l1e1`, …) doivent être **uniques** : ils servent de clés pour la
répétition espacée.

```ts
{
  id: 'u1l1e1',
  type: 'choice',
  instruction: 'Choisis la bonne réponse',
  question: 'Que signifie « hello » ?',
  options: ['Bonjour', 'Au revoir', 'Merci', 'Pardon'],
  answer: 'Bonjour',
}
```

Types disponibles :

| Type       | Champs principaux                                                |
| ---------- | ---------------------------------------------------------------- |
| `choice`   | `question`, `options[]`, `answer`                                 |
| `wordbank` | `question`, `answer[]`, `distractors[]`                           |
| `listen`   | `text` (prononcé), `options[]`, `answer`                          |
| `match`    | `pairs[]` avec `left` / `right`                                   |
| `type`     | `question`, `answer`, `accepted[]` (variantes)                    |

Des fonctions utilitaires (`choice`, `wordbank`, `listen`, `match`, `type`) sont définies en
haut du fichier pour écrire le contenu plus vite.

Pour ajouter une nouvelle langue, ajoute-la dans `src/data/languages.ts`, complète ses
traductions dans `src/data/phrasebook.ts` et ses consignes dans `src/data/instructions.ts`.
La synthèse vocale utilise automatiquement la locale de la langue cible.

## Comment fonctionne la progression

- **XP** : 10 XP par leçon (5 en révision) + bonus de 5 XP si 100 % de réussite, 3 XP si ≥ 80 %.
- **Objectif quotidien** : réglable dans le profil (10, 20, 30 ou 50 XP).
- **Série** : +1 le premier jour actif, conservée si tu reviens le lendemain ; la meilleure
  série est conservée séparément.
- **Répétition espacée** : réussite → intervalle 1 jour, 3 jours, puis `intervalle × facilité` ;
  erreur → retour dès le lendemain et facilité réduite. Chaque exercice est suivi
  individuellement.
- **Historique** : chaque session alimente l’activité du jour (XP, leçons, révisions, réponses
  justes sur total). Les 180 derniers jours sont conservés pour le graphique d’activité, les
  prévisions et les succès.
- **Format des sauvegardes** : schéma `version: 1` décrit dans `src/lib/storage.ts`. Les champs
  ajoutés en 0.2 (historique, thème, langue d’interface, vitesse de lecture, meilleure série)
  sont optionnels à la lecture : les sauvegardes 0.1.x sont migrées sans perte, les valeurs
  sont bornées et les cartes mal formées ignorées.
- **Stockage** : clé `verbo.progress.v1` dans `localStorage` sur le web ; fichier chiffré
  `progress.enc` (DPAPI) dans l’application Windows. « Exporter ma progression » télécharge
  `verbo-progression-AAAA-MM-JJ.json` ; « Importer une progression » vérifie le JSON (version 1,
  structure, 5 Mo maximum) et refuse un fichier invalide sans modifier la progression ;
  « Réinitialiser » efface tout.

## Tests

- **Unitaires (Vitest)** : `npm test` — 51 tests couvrant le stockage et sa migration, la
  validation d’import, l’historique, les règles de session (XP, série, objectif), les
  statistiques et prévisions, les 11 succès, le thème, l’i18n FR/EN, la normalisation des
  réponses, la répétition espacée et la génération des cours.
- **Bout en bout (Playwright)** : `npm run test:e2e` — build de production puis 4 scénarios :
  onboarding → leçon complète → XP et persistance ; les 5 types d’exercices ; le profil
  (statistiques, succès, import, thème, langue d’interface) ; les raccourcis clavier.
- **CI** : `.github/workflows/ci.yml` exécute le lint, les tests unitaires, le build puis les
  tests e2e sur chaque push et pull request.

## PWA et installation

- Le manifeste et le service worker sont générés au build par `vite-plugin-pwa`.
- Sur Chrome/Edge : icône d’installation dans la barre d’adresse.
- Sur iPhone : Partager → « Sur l’écran d’accueil ».
- Sur Windows, tu peux aussi empaqueter le site en MSIX avec
  [PWABuilder](https://www.pwabuilder.com/) — c’est exactement le principe du paquet Duolingo
  que tu as fourni : un manifeste Edge PWA, sans le code de l’application.

## Feuille de route possible

- Connexion Google / Facebook et synchronisation de la progression : l’implémentation OAuth
  (PKCE, `state`, jetons chiffrés) est prête à être branchée dès réception des identifiants
  développeur Google et Meta.
- Relecture des 20 modules A1 par des locuteurs natifs et enrichissement du contenu.
- Plus de cours et de langues (contenu communautaire).
- Audio enregistré ou TTS local (Piper) pour un rendu plus naturel.
- Ligues et quêtes.
- Statistiques avancées, objectifs personnalisés et rappels.

## Rejoindre le projet

Verbo grandit avec les contributions. Tout le monde peut aider, même sans être développeur :

- [Feuille de route](./ROADMAP.md) — les priorités et les prochaines versions ;
- [Discussions](https://github.com/abdokhaldi679-eng/verbo/discussions) — questions, idées,
  échanges ;
- [Issues](https://github.com/abdokhaldi679-eng/verbo/issues) — bugs et chantiers ouverts ;
- [Bonnes premières issues](https://github.com/abdokhaldi679-eng/verbo/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
  — pour commencer en douceur ;
- [Guide de contribution](./CONTRIBUTING.md) et [code de conduite](./CODE_OF_CONDUCT.md).

Profils recherchés : développeurs React/TypeScript, Android et Electron ; **locuteurs natifs**
des 20 langues pour relire les cours ; designers UI/UX ; traducteurs ; testeurs Windows,
Android et navigateurs.

Pour proposer une amélioration :

1. Fork du dépôt ou création d’une branche dédiée.
2. `npm install` puis `npm run dev`.
3. `npm run lint`, `npm test`, `npm run build` et `npm run test:e2e`.
4. Pull request avec une description claire et une capture si l’interface change.

## Licence

MIT — voir [LICENSE](./LICENSE). Tu peux réutiliser, modifier et distribuer le code, y compris
commercialement, en conservant la mention de licence. Le **contenu pédagogique** que tu ajoutes
reste sous ta responsabilité.
