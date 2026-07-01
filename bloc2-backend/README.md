# Bloc 2 - Back-office Wakdo (l'"arriere")

Le serveur HTTP qui gere :
- l'API JSON consommee par la borne (`/flux/carte` et `/flux/vague`)
- les ecrans staff `/hall/*` (cuisine + comptoir)

Stack : **Node.js 20 / Express / mysql2 / bcryptjs**. POO en classes ES6
avec une mere abstraite `Tronc` + 3 entites concretes.

## Architecture du dossier

```
bloc2-backend/
├─ schema.sql            la base : 4 tables + 9 saveurs seed
├─ package.json
├─ serveur.js            point d'entree Express
├─ graine.js             cree/reinitialise les 3 comptes seed (ON DUP KEY)
├─ entree.sh             entrypoint Docker : attend MySQL, lance graine,
│                        puis demarre serveur.js
├─ tronc/                les classes du modele
│  ├─ Veine.js           le pool mysql2 + helpers lire/ecrire
│  ├─ Tronc.js           classe mere abstraite (extraire/saisir/purger)
│  ├─ Saveur.js          un produit de la carte
│  ├─ Vague.js           une commande client + cycle d'etat
│  └─ Pilote.js          un compte staff + bcryptjs
├─ hall/                 templates HTML des ecrans staff
│  ├─ _base.js           squelette commun + helper esc()
│  ├─ connexion.js
│  ├─ bord.js
│  ├─ cuisine.js
│  └─ comptoir.js
├─ tests/                tests unitaires natifs (node:test)
│  └─ vague.test.js
└─ design/
   └─ style-arriere.css  style des ecrans staff
```

## Le modele

`Tronc` est une classe abstraite mere qui factorise les operations qui
revenaient partout : `extraire()` (liste tout), `saisir($id)` (recup par id)
et `purger()` (delete). La methode `fixer()` (le save) reste a chaque enfant
parce que les colonnes changent a chaque fois.

Les 3 entites :
- `Saveur` : un produit de la carte + `carte()` / `parBloc()`
- `Vague` : une commande client + `pourCuisine()` / `pourComptoir()` /
  `pousser($vers)` / `ajouterLigne()`
- `Pilote` : un compte staff + `entrer(pseudo, mdp)` + `empreindre(clair)` (bcryptjs)

## Cycle d'une vague

```
captee  ->  chauffe  ->  criee  ->  quittee
   ^          ^           ^          ^
   |          |           |          |
 borne    cuisine     cuisine    comptoir
           clique      clique     clique
```

La "criee" c'est le moment ou le cuisinier annonce la commande au comptoir
(comme dans les vraies cuisines). Quand la vague passe a `quittee` on stamp
`rendue_le = NOW()`.

## Securite

- mots de passe en **bcryptjs** (10 rounds, version JS pure pour eviter le
  build natif de bcrypt dans Alpine)
- prepared statements partout (placeholders `?` mysql2)
- session Express avec `httpOnly + sameSite=lax + secure` en prod
- `req.session.regenerate()` apres connexion (anti session fixation)
- middleware `exigePoste(...postes)` sur chaque route a risque
- creation d'une vague en transaction (sinon en cas de plantage on aurait
  une vague vide en base)
- demarrage du conteneur idempotent (entrypoint qui peut etre rejoue sans
  bouger les donnees, grace au ON DUPLICATE KEY UPDATE dans graine.js)

## Routes

### API publique (consommee par la borne)
- `GET  /flux/carte` (option `?bloc=burgers`)
- `POST /flux/vague` (body JSON `{appel, canal, montant, lignes:[...]}`)

### Espace staff (avec session)
- `GET  /hall/connexion` / `POST /hall/connexion`
- `GET  /hall/sortie`
- `GET  /hall/bord`
- `GET  /hall/cuisine` + `POST /hall/cuisine/pousser` (admin, cuisine)
- `GET  /hall/comptoir` + `POST /hall/comptoir/quitter` (admin, comptoir)

## Lancer en local (sans Docker)

```bash
mysql -u root -p < schema.sql
cp .env.example .env       # remplir
npm install
npm run comptes            # cree admin/cuisine/comptoir (mdp wakdo2026)
npm start                  # ou npm run dev (auto reload)
```

Puis : http://localhost:8000/hall/connexion

## Comptes de demo

| Pseudo   | Mot de passe | Poste    |
| -------- | ------------ | -------- |
| admin    | wakdo2026    | admin    |
| cuisine  | wakdo2026    | cuisine  |
| comptoir | wakdo2026    | comptoir |

## Tests

```bash
npm test
```

(4 tests sur le cycle des etats d'une vague, j'ai pas mis de couverture
sur tout)

## A finir si j'ai le temps

- ajouter un ecran "historique" des vagues quittees du jour
- mettre en place supertest pour tester l'API
- valider plus en detail le payload (Joi ou Zod) sur POST /flux/vague
