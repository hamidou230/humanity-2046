# CI/CD et déploiement — HUMANITY 2046

Ce document explique comment le code passe de l'ordinateur d'un membre de l'équipe au site public, pour que chacun puisse le comprendre et le maintenir.

## 1. Vue d'ensemble

```
feature/xxx ──PR──▶ develop ──PR──▶ main ──auto──▶ Render (production)
                │                 │
                └── CI ───────────┘   (la CI doit être verte pour fusionner)
```

| Environnement | Où | Configuration |
|---|---|---|
| Développement | Ordinateur local | `backend/.env` (copié depuis `.env.example`), proxy Vite pour `/api` |
| Production | Render | Variables définies dans `render.yaml` et le tableau de bord Render |

Les deux environnements ne partagent ni fichier `.env`, ni base de données.

## 2. Intégration continue (GitHub Actions)

Fichier : `.github/workflows/ci.yml`. Elle se lance à chaque push sur `main` / `develop` et à chaque Pull Request.

| Job | Étapes |
|---|---|
| **Frontend** | `npm ci` → `npm run lint` → `npm test` → `npm run build` |
| **Backend** | `npm ci` → `npm run lint` → `npm test` → démarrage réel du serveur + appel à `/api/health` |

- `npm ci` installe exactement les versions du `package-lock.json` (builds reproductibles).
- La version de Node vient du fichier `.nvmrc` (la même que sur Render).
- Une règle de protection sur `main` exige que les deux jobs soient verts avant tout merge.

Voir le résultat : onglet **Actions** du dépôt GitHub, ou l'encadré en bas de chaque Pull Request.

## 3. Déploiement continu (Render)

Fichier : `render.yaml` (Blueprint Render). Il décrit deux services :

| Service | Type | Contenu |
|---|---|---|
| `humanity-2046` | Site statique | Build React (`frontend/dist`), servi par le CDN de Render |
| `humanity-2046-api` | Web service Node | API Express (`backend/`) |

### Première mise en place (une seule fois)

1. Créer un compte sur https://render.com avec **« Sign in with GitHub »**.
2. **New → Blueprint**, choisir le dépôt `hamidou230/humanity-2046`, puis **Apply**.
3. Attendre la fin des deux builds (quelques minutes).
4. Vérifier les URL attribuées. Si Render a ajouté un suffixe (nom déjà pris), corriger dans **Environment** :
   - `CORS_ORIGINS` du service API = URL exacte du site ;
   - `VITE_API_URL` du site = URL exacte de l'API, puis **Manual Deploy** du site (la variable est intégrée au build).

### Ensuite

Chaque merge sur `main` redéploie automatiquement les deux services. Render vérifie `/api/health` avant de basculer le trafic vers la nouvelle version.

### Vérification après déploiement

```bash
curl https://humanity-2046-api.onrender.com/api/health   # → {"status":"ok",...}
```

Puis ouvrir le site : le menu affiche « Serveur des contributions : en ligne ».

## 4. Surveillance

- **Journaux** : tableau de bord Render → service → **Logs**. Ils sont au format JSON (pino) ; les en-têtes sensibles et les adresses IP sont retirés.
- **Santé** : `/api/health`, interrogé par Render en continu.
- **Offre gratuite** : l'API s'endort après ~15 min sans trafic ; le premier appel suivant prend ~30 à 60 s. Le musée reste utilisable pendant ce temps.

## 5. Base de données (phase 5) — décision en attente

Sur l'offre gratuite de Render, le disque est effacé à chaque redémarrage : une base SQLite y serait perdue. Avant d'activer le Future Lab et le Hall of Legacy en production, il faudra :

- soit passer le service API sur une offre payante avec **disque persistant** ;
- soit choisir un autre hébergeur avec volume persistant (ex. Railway).

La sauvegarde prévue (§8.5.6) consistera à copier régulièrement le fichier `.db`.

## 6. Secrets

- Aucun secret dans le code ni dans Git (`.gitignore` exclut tous les `.env`).
- Les variables `VITE_*` sont **publiques** (intégrées au JavaScript du site) : n'y mettre que des URL.
- Les éventuels secrets futurs se définissent dans Render → **Environment**, jamais dans `render.yaml`.
