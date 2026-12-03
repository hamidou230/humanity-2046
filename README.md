# HUMANITY 2046 — The Museum of Tomorrow

> *Discover the past. Experience the future. Preserve humanity's legacy.*

Musée numérique immersif sur les réussites de l'humanité entre 2006 et 2046 : portail temporel, hall principal, six salles 3D où l'on se déplace librement, Time Machine, Future Lab, Hall of Legacy et certificat d'explorateur.

**Équipe VIKINGS — La Nuit de l'Info 2026 (20e édition).** *Building the Future, Preserving Humanity.*

| | |
|---|---|
| Site public | https://humanity-2046.onrender.com *(après le premier déploiement)* |
| API | https://humanity-2046-api.onrender.com/api/health |
| Cahier des charges | *Cahier des charges – HUMANITY 2046 v2* (PDF de l'équipe) |

---

## Démarrage rapide (local)

Prérequis : **Node.js 22 ou plus** (24 recommandé, voir `.nvmrc`) et npm.

```bash
git clone https://github.com/hamidou230/humanity-2046.git
cd humanity-2046

# 1. Backend (terminal 1) — http://localhost:3001
cd backend
cp .env.example .env
npm install
npm run dev

# 2. Frontend (terminal 2) — http://localhost:5173
cd frontend
npm install
npm run dev
```

En développement, le frontend appelle `/api/...` et Vite redirige ces appels vers `http://localhost:3001` (voir `frontend/vite.config.js`). Le musée fonctionne aussi **sans** backend : seules les contributions des visiteurs sont alors indisponibles, avec un message explicatif.

## Scripts

| Dossier | Commande | Rôle |
|---|---|---|
| `frontend/` | `npm run dev` | Serveur de développement Vite |
| | `npm run build` | Build de production dans `dist/` |
| | `npm run preview` | Sert le build de production en local |
| | `npm run lint` | Vérification du code (oxlint) |
| | `npm test` | Tests (Vitest + Testing Library) |
| `backend/` | `npm run dev` | API avec rechargement automatique (lit `.env`) |
| | `npm start` | API en mode production |
| | `npm run lint` | Vérification du code (oxlint) |
| | `npm test` | Tests (node:test + supertest) |

## Structure du code

```
humanity-2046/
├─ .github/workflows/ci.yml   Intégration continue (GitHub Actions)
├─ render.yaml                Déploiement production (Render Blueprint)
├─ docs/                      Architecture, déploiement, conventions
├─ frontend/                  React + Vite + Tailwind + R3F
│  └─ src/
│     ├─ app/                 Providers globaux (réglages, animations réduites)
│     ├─ animations/          Conventions d'animation (durées, easings, variants)
│     ├─ components/          common/ navigation/ museum/ interactive/
│     ├─ data/                Contenu : salles, crédits, i18n/{fr,en,ar}.json
│     ├─ hooks/  i18n/  layouts/  pages/  scenes/  services/  styles/  utils/
│     └─ test/                Tests Vitest
└─ backend/                   Node.js + Express
   ├─ src/
   │  ├─ config/env.js        Variables d'environnement validées (Zod)
   │  ├─ middleware/          Gestion centralisée des erreurs
   │  ├─ routes/              Endpoints REST
   │  ├─ utils/               Logger (pino), HttpError
   │  ├─ app.js               Application Express (sécurité, CORS, rate limit)
   │  └─ server.js            Démarrage + arrêt propre
   └─ tests/                  Tests node:test + supertest
```

## API REST

| Méthode | Endpoint | Rôle | Statut |
|---|---|---|---|
| GET | `/api/health` | État du serveur | ✅ Phase 2 |
| GET / POST | `/api/inventions` (`?sort=recent\|popular`) | Future Lab | ✅ |
| POST | `/api/inventions/:id/like`, `/api/inventions/:id/report` | J'apprécie / Signaler | ✅ |
| GET / POST | `/api/messages` | Hall of Legacy | ✅ |
| POST | `/api/messages/:id/report` | Signaler un message | ✅ |

Le certificat est dessiné dans le navigateur (aucune donnée envoyée au serveur). Une contribution signalée 3 fois est masquée.

Toutes les erreurs ont la même forme : `{ "error": { "code": "...", "message": "..." } }`.

## Variables d'environnement

Les modèles commentés sont dans [`backend/.env.example`](backend/.env.example) et [`frontend/.env.example`](frontend/.env.example). Les fichiers `.env` ne sont **jamais** versionnés ; en production, les valeurs sont définies dans Render.

| Variable | Où | Rôle |
|---|---|---|
| `NODE_ENV` | backend | `development` / `production` / `test` |
| `PORT` | backend | Port d'écoute (fourni par Render en production) |
| `CORS_ORIGINS` | backend | Origines du frontend autorisées, séparées par des virgules |
| `LOG_LEVEL` | backend | Niveau des journaux (`info` par défaut) |
| `RATE_LIMIT_MAX` | backend | Requêtes max par IP et par 15 minutes |
| `VITE_API_URL` | frontend | URL publique de l'API (vide en développement) |

## Workflow Git

- `main` : version en production, protégée. On n'y pousse jamais directement ; un merge n'est possible que si la CI passe.
- `develop` : branche d'intégration.
- `feature/<module>` (ex. `feature/time-portal`) : une branche par module, ouverte depuis `develop`, fusionnée par Pull Request.
- Quand `develop` est stable : Pull Request `develop → main`, ce qui déclenche le déploiement.
- Messages de commit : `type(portée): description` — ex. `feat(lobby): add walkable hall`, `fix(api): validate message length`.

Détails CI/CD et déploiement : [`docs/DEPLOIEMENT.md`](docs/DEPLOIEMENT.md).

Fonctionnement des salles 3D et intégration dans un autre projet : [`docs/SALLES-3D.md`](docs/SALLES-3D.md).

## Crédits

Toutes les ressources (polices, modèles 3D, images, sons) sont libres de droits ; la liste complète avec licences est sur la page **Crédits** du site (`frontend/src/data/credits.js`).

## Équipe VIKINGS

*Répartition des rôles : à compléter par l'équipe.*
