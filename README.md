# Wakdo - projet de fin de formation

Mon projet pour la certif : une borne tactile de commande pour le fast-food
Wakdo, plus un back-office en Node.js (l'"arriere") pour l'equipe cuisine et
comptoir. Le tout conteneurise avec Docker pour la prod.

## Decoupage

3 blocs (j'ai prefere bien faire 3 blocs solides plutot que d'en bacler 4) :

- **`bloc1-frontend/`** : borne client (HTML + CSS + JS vanilla + Tippy.js)
- **`bloc2-backend/`** : back-office Node.js (Express + mysql2 + bcryptjs)
- **`bloc5-devops/`** : Docker Compose + pipeline GitHub Actions

Chaque bloc a son propre README.

## Identite

- police : **Inter**
- palette : indigo `#2b3a7a`, abricot `#e89556`, sable `#faf3e4`

## Pour tout lancer (Docker)

```bash
cd bloc5-devops
cp .env.example .env       # mettre des vrais mots de passe
docker compose up -d --build
```

C'est tout. L'entrypoint du conteneur back (`entree.sh`) attend que MySQL
reponde, lance `graine.js` pour creer les 3 comptes seed (idempotent, ON
DUPLICATE KEY UPDATE), puis demarre Express. Pas besoin de `docker exec`
manuel.

Puis :
- borne : http://localhost/
- back-office : http://localhost/hall/connexion

## Comptes de demo

Mot de passe commun : `wakdo2026`

- `admin` - acces a tout
- `cuisine` - ecran cuisine uniquement
- `comptoir` - ecran comptoir uniquement

## Notes perso (a reprendre)

L'ensemble tourne mais j'ai 2-3 trucs a finir :
- la conformite RGPD cote ticket de retrait (mentions, conservation)
- exporter un dossier UI/UX (persona Figma, analyse concurrence)
- un vrai deploiement sur un domaine (la conf nginx est prete, j'attends
  juste d'avoir un VPS)

Le reste (la borne, le back, Docker, les sessions, le demarrage auto,
les tests, le rollback potentiel) me parait propre.
