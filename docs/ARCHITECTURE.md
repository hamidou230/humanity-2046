# Architecture — HUMANITY 2046

Référence : *Cahier des charges – HUMANITY 2046 v2*. Ce document résume les choix techniques validés en phase 1.

## Frontend

- **React 19 + Vite, JavaScript.** Une route par espace : `/` (portail), `/lobby`, `/hall/:hallId`, `/time-machine`, `/lab`, `/legacy`, `/passport`, `/credits`. Toutes les pages après l'intro sont chargées à la demande (`React.lazy`).
- **Une seule scène 3D par page**, construite sur un composant commun `WalkableSpace` (phase 3) : déplacement à la première personne (`PointerLockControls` + `KeyboardControls` de Drei, joystick tactile maison), collisions simples par boîtes, sans moteur physique.
- **Salles pilotées par les données** : `src/data/halls.js` (+ fiches par salle en phase 3). Les six salles partagent le même code ; seuls les données, la scène et la transition d'entrée changent.
- **Mode sans 3D** (phase 3) : si WebGL est absent, sur appareil faible ou au choix du visiteur, navigation 2D avec les mêmes fiches.
- **État global** sans bibliothèque : contextes React (langue, réglages ; Passport en phase 6, persisté en `localStorage`).
- **i18n maison** : `src/i18n/translate.js` + dictionnaires `src/data/i18n/{fr,en,ar}.json`. Le changement de langue met à jour `<html lang dir>` ; en arabe la mise en page passe en RTL. Un test vérifie que les trois dictionnaires ont les mêmes clés.

## Système de design

Tous les jetons sont dans `src/styles/index.css` (`@theme` de Tailwind v4) :

| Jeton | Valeur | Usage (§3.1) |
|---|---|---|
| `void` | `#04060d` | Noir profond : fond |
| `night` | `#0b1430` | Bleu nuit : environnement |
| `neon` | `#2ee6ff` | Cyan électrique : éléments interactifs |
| `plasma` | `#8b5cf6` | Violet : technologie, IA, fiction |
| `relic` | `#e9b949` | Doré : réussites historiques |
| `ink` | `#f4f7ff` | Blanc : textes |

Polices (§3.2) : `font-display` Space Grotesk (titres), `font-sans` Inter (textes), `font-tech` Orbitron (éléments numériques). En arabe, IBM Plex Sans Arabic passe en premier.

Composants de base : `Button` (primary / ghost / icon), `GlassPanel`, `ContentBadge` (historique / vérifiable / **Projection imaginée**), `PageHeader`, `Loader`.

## Conventions d'animation

Voir `src/animations/tokens.js`.

| Outil | Usage |
|---|---|
| GSAP | Séquences cinématographiques : portail, 6 transitions de salle, mouvements de caméra |
| Framer Motion | Interface : transitions de page, panneaux, cartes, menus |
| CSS | Micro-interactions uniquement (survol, focus) |

Réduction des animations : préférence système **ou** bouton de la barre du haut. Elle est appliquée automatiquement à Framer Motion (`MotionConfig`) et aux animations CSS (`html[data-motion]`). Les séquences GSAP doivent lire `reducedMotion` via `useSettings()` et utiliser `gsapDuration()`.

## Backend

Node.js + Express 5, organisé en `routes → controllers → services → db`. Sécurité : Helmet, CORS limité aux origines configurées, corps JSON ≤ 10 ko, rate limiting par IP, erreurs centralisées au format `{ error: { code, message } }`, logs JSON pino sans données sensibles.

Base SQLite (phase 5) :

- `inventions(id, name, problem, description, how_it_works, likes, reports, hidden, created_at)`
- `messages(id, kind, content, author_alias, reports, hidden, created_at)`
- `certificates(id, visitor_name, halls_completed, issued_at)`

Modération (§5.2) : longueur maximale, filtre de mots côté serveur, bouton « Signaler » ; masquage automatique à 3 signalements.
