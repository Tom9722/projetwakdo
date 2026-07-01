# Bloc 5 - DevOps

Mise en prod du projet : tout conteneurise avec Docker Compose + un pipeline
CI sur GitHub Actions.

## Schema

```
            navigateur client
                  |
                  v  :80
          +----------------+
          |  proxy (nginx) |  reverse proxy + borne (bloc 1)
          +-------+--------+
                  |
                  v  :8000
          +----------------+
          |   back (Node)  |  Express + sessions (bloc 2)
          +-------+--------+
                  |
                  v  :3306
          +----------------+
          | bdd (MySQL 8)  |  volume arriere_data
          +----------------+
```

Reseau Docker dedie : `arriere_net`. Un seul port expose sur l'hote (80).

## Demarrage automatique

L'entrypoint du conteneur `back` est `entree.sh` qui :
1. attend que MySQL reponde
2. lance `graine.js` pour creer les 3 comptes seed (ON DUPLICATE KEY UPDATE,
   donc rejouable sans casser les donnees)
3. demarre `serveur.js`

Pas besoin de `docker exec` manuel apres le `up`.

## Les routes nginx

- `/`         -> borne (statique)
- `/flux/*`   -> back Node (API JSON publique)
- `/hall/*`   -> back Node (espace staff avec session)

## Securite

- conteneurs en user non-root :
  - back Node : `pilote` (uid 4200)
  - proxy nginx : `pilote` (uid 4201)
- secrets via `.env` (jamais commit, `.gitignore` racine + `.env.example`)
- entetes nginx : X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff,
  Referrer-Policy, `server_tokens off`, gzip sur les types texte
- healthcheck MySQL + `depends_on: condition: service_healthy`
- la bdd n'est pas exposee sur l'hote
- `NODE_ENV=production` -> `cookie.secure = true`

## Pipeline CI (`.github/workflows/ci.yml`)

3 jobs :

1. **tester** : check syntaxe JS du back, presence d'`index.html`, tests
   unitaires (`node --test`), charge `schema.sql` sur un MySQL en service
   et verifie les tables principales
2. **fabriquer** : `docker compose build` des 2 images
3. **expedier** : sur tag `v*`, enregistre le SHA dans un artifact (le vrai
   job ssh est en commentaire en attendant un serveur de prod)

## Lancer en local

```bash
cp .env.example .env       # mettre des mdp reels
docker compose up -d --build
docker compose logs -f back
```

Puis :
- borne : http://localhost/
- arriere : http://localhost/hall/connexion

## Variables d'env attendues

| Variable        | Exemple        |
| --------------- | -------------- |
| DB_ROOT         | un_root_solide |
| DB_BASE         | wakdo_arriere  |
| DB_USER         | wakdo          |
| DB_MDP          | mdp_user       |
| SESSION_SECRET  | chaine_longue_aleatoire |

## Couper proprement

```bash
docker compose down            # garde les donnees
docker compose down -v         # efface aussi le volume mysql
```

## A finir

- vrai job de deploy SSH dans la CI (pour l'instant juste un artifact)
- HTTPS via Caddy ou letsencrypt
- un job rollback en cas d'echec
