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

## 5. Base de données (Turso)

Le disque de l'offre gratuite de Render est effacé à chaque redémarrage. Les contributions des visiteurs (Future Lab, Hall of Legacy) sont donc stockées dans **Turso**, une base SQLite hébergée (offre gratuite), via la bibliothèque `@libsql/client`. Le même code utilise :

| Environnement | `DATABASE_URL` |
|---|---|
| Développement | `file:data/humanity-2046.db` (fichier local, ignoré par Git) |
| Tests | base en mémoire, recréée à chaque test |
| Production | `libsql://humanity-2046-<compte>.turso.io` |

Les tables sont créées automatiquement au démarrage du serveur.

### Mise en place (une seule fois)

1. Créer un compte sur https://turso.tech (« Sign in with GitHub »).
2. **Create Database** : nom `humanity-2046`, région la plus proche de Render (Europe si le service Render est à Francfort).
3. Copier l'**URL** de la base (commence par `libsql://`).
4. **Create Token** (accès lecture + écriture, sans expiration) et copier le jeton. **C'est un secret** : ne le coller nulle part ailleurs que dans Render.
5. Dans Render, service `humanity-2046-api` → **Environment** : `DATABASE_URL` = l'URL, `DATABASE_AUTH_TOKEN` = le jeton (Render les demande déjà lors de la création du Blueprint).

Si `DATABASE_URL` est absent en production, le serveur démarre quand même mais écrit un avertissement dans les journaux : les contributions seraient perdues au redémarrage.

### Règles de l'offre gratuite à connaître

- **Turso** : 5 Go, 500 millions de lectures et 10 millions d'écritures par mois — très au-delà des besoins du musée. Une base gratuite **inactive pendant environ 10 jours est archivée**. Le moniteur ci-dessous l'évite : chaque appel à `/api/health` fait une requête `SELECT 1` sur la base.
- **Render** : 750 heures gratuites par mois et par compte, soit un seul service web allumé en permanence (le site statique ne compte pas). Ne pas créer d'autre service web gratuit sur le même compte.

### Garder le serveur éveillé (UptimeRobot)

1. Créer un compte gratuit sur https://uptimerobot.com.
2. **New monitor** → type **HTTP(s)**, URL `https://humanity-2046-api.onrender.com/api/health`, intervalle **5 minutes**.
3. Le serveur ne s'endort plus (il s'endort après 15 min sans visite) et la base Turso reste active. UptimeRobot envoie aussi un e-mail si le serveur tombe.

Même si le serveur dort, le site l'appelle dès l'arrivée du visiteur et affiche « Le serveur se réveille… ».

### Sauvegarde

Depuis le tableau de bord Turso, ou avec l'outil `turso` : `turso db shell humanity-2046 .dump > sauvegarde.sql`.

## 6. Secrets

- Aucun secret dans le code ni dans Git (`.gitignore` exclut tous les `.env`).
- Les variables `VITE_*` sont **publiques** (intégrées au JavaScript du site) : n'y mettre que des URL.
- Les éventuels secrets futurs se définissent dans Render → **Environment**, jamais dans `render.yaml`.
