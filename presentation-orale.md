# Présentation orale — Projet Wakdo (Thomas Lavol)
## Certification RNCP 37805 — Développeur Web

**Durée cible : 15-20 minutes**
**Public : jury de certification (2-3 personnes)**

---

## 1. Introduction (1 minute)

> Bonjour, je suis Thomas Lavol. Je vais vous présenter mon projet de fin de
> formation : Wakdo, une borne de commande tactile pour fast-food, avec son
> back-office équipe et son orchestration Docker.
>
> Le projet couvre trois blocs de la certification :
> - **Bloc 1** — la borne client en HTML/CSS/JavaScript vanilla
> - **Bloc 2** — le back-office en Node.js (que j'ai appelé "l'arrière")
> - **Bloc 5** — la mise en production avec Docker Compose et un pipeline CI
>   sur GitHub Actions
>
> J'ai volontairement fait le choix de bien faire 3 blocs solides plutôt que
> d'en bâcler 4. Je vais d'abord vous présenter l'architecture globale, puis
> rentrer dans le détail de chaque bloc.

---

## 2. Architecture générale (2 minutes)

> Voici comment les trois blocs s'articulent :

```
                       [ Client tactile ]
                              |
                              | HTTP :80
                              v
                  +----------------------+
                  |   nginx (proxy)      |
                  | + borne statique     |
                  +----------+-----------+
                             |
              +--------------+--------------+
              |                             |
              v                             v
          / (statique)                  /flux/    /hall/
       [ Borne bloc 1 ]              [ Back Node bloc 2 ]
                                      Express + sessions
                                          |
                                          | mysql2 (pool)
                                          v
                                    +-----------+
                                    | MySQL 8   |
                                    | wakdo_    |
                                    | arrière   |
                                    +-----------+
```

> Le client tape sur la borne (bloc 1). Quand il valide sa commande, le
> JavaScript envoie un POST JSON sur `/flux/vague`, qui est proxifié par
> nginx vers le back Node sur le port 8000. Le back enregistre la commande
> en base et renvoie un temps d'attente estimé.
>
> En parallèle, les écrans staff sont sur `/hall/` — connexion, tableau de
> bord, écran cuisine, écran comptoir. Tout passe par le même proxy nginx.
>
> Toute la stack est conteneurisée : 3 services Docker (proxy, back, bdd)
> sur un réseau isolé `arriere_net`. Un seul port est exposé sur l'hôte
> (le 80), la base n'est pas accessible depuis l'extérieur.

---

## 3. Bloc 1 — la borne client (3 minutes)

> Le bloc 1 c'est du HTML + CSS + JavaScript natif, sans framework. J'ai
> intégré **Tippy.js** en CDN pour les info-bulles, mais c'est la seule
> bibliothèque externe.
>
> Le parcours utilisateur :
> 1. Écran d'accueil : sur place ou à emporter
> 2. Écran principal : les rubriques (menus / burgers / sandwichs / wraps /
>    salades / encas / frites / boissons / sauces / desserts) à gauche, la
>    grille de produits au centre
> 3. Sur les menus, l'utilisateur ouvre une fenêtre de composition pour
>    choisir burger + accompagnement + boisson + sauce optionnelle, avec
>    l'option grande taille à +0,50 €
> 4. Sur les autres rubriques, ajout direct au panier
> 5. Dans le panier, on peut ajuster les quantités avec des boutons +/-
>    à tout moment
> 6. Validation par un numéro de retrait (1 à 999)
> 7. Affichage du ticket avec le temps d'attente estimé

**[Démo : montrer le parcours sur la borne]**

> Côté code, j'ai une seule variable `URL_VAGUE = '/flux/vague'`. Le payload
> envoyé est en JSON : `{ appel, canal, montant, lignes }`. Si l'API n'est
> pas joignable — par exemple en démo sans base — j'affiche quand même le
> ticket pour ne pas bloquer.
>
> L'identité visuelle :
> - Police **Inter**
> - Palette **indigo / abricot / sable**
> - Référencement complet : meta description, balises OpenGraph,
>   theme-color, favicon SVG
> - Accessibilité : aria-label sur les boutons, aria-hidden sur les emojis
>   décoratifs, role="alert" sur les messages d'erreur

---

## 4. Bloc 2 — le back-office "arrière" (6 minutes)

> Le bloc 2 c'est ma plus grosse partie. Stack **Node.js 20 + Express +
> mysql2 + bcryptjs**. POO en classes ES6 avec héritage.

### 4.a. Le modèle de données

> 4 tables :

```
+--------------+        +----------+
|  pilote      |        | saveur   |
|--------------|        |----------|
| id           |        | id       |
| pseudo       |        | nom      |
| empreinte    |        | bloc     |
| poste        |        | cout     |
| (admin/      |        | image    |
|  cuisine/    |        | sur_carte|
|  comptoir)   |        +----------+
+--------------+

+--------------+        +--------------+
|  vague       |  1 ─── N  vague_ligne |
|--------------|        |--------------|
| id           |<-------| vague_id (FK)|
| appel        |        | nom          |
| canal        |        | cout         |
| montant      |        | quantite     |
| etat         |        +--------------+
| debut_le     |
| rendue_le    |
+--------------+
```

> Choix techniques :
> - `pilote` pour le staff, mot de passe en bcryptjs dans la colonne `empreinte`
> - `saveur` pour les produits de la carte, avec un index sur `bloc` car on
>   filtre dessus
> - `vague` pour les commandes — j'aime bien ce vocabulaire métier, en
>   cuisine pro on parle de "vague" de commandes
> - `vague_ligne` avec FK vers `vague` et `ON DELETE CASCADE` pour pas
>   avoir de lignes orphelines

### 4.b. Le cycle d'une vague

```
   captee     ->     chauffe     ->     criee     ->     quittee
   (borne)         (cuisine)         (cuisine)         (comptoir)
                    clique           clique             clique
```

> - **captee** : la borne vient de poser la commande
> - **chauffe** : la cuisine a commencé à la préparer
> - **criee** : c'est le moment où le cuisinier annonce la commande au
>   comptoir — c'est un vrai terme de cuisine pro
> - **quittee** : le comptoir l'a remise au client, on stamp `rendue_le`
>   pour pouvoir faire des stats plus tard

### 4.c. L'architecture du code

```
bloc2-backend/
├─ serveur.js        point d'entrée Express
├─ graine.js         crée les 3 comptes seed (idempotent)
├─ entree.sh         entrypoint Docker (attend MySQL, lance graine, démarre)
├─ tronc/            les classes du modèle
│  ├─ Veine.js       pool MySQL singleton
│  ├─ Tronc.js       classe abstraite mère
│  ├─ Saveur.js      un produit (extends Tronc)
│  ├─ Vague.js       une commande (extends Tronc)
│  └─ Pilote.js      un compte staff (extends Tronc)
├─ hall/             templates HTML des écrans staff
│  ├─ _base.js       squelette commun + helper esc()
│  ├─ connexion.js
│  ├─ bord.js
│  ├─ cuisine.js
│  └─ comptoir.js
├─ tests/
│  └─ vague.test.js  4 tests unitaires (node:test)
└─ design/
   └─ style-arriere.css
```

> Le pattern POO :
> - Une classe abstraite **Tronc** qui factorise `extraire()` (liste tout),
>   `saisir(id)` (cherche par id), `purger()` (delete)
> - La méthode `fixer()` (le save) est volontairement abstraite : chaque
>   classe fille doit l'implémenter parce que les colonnes sont différentes
>   d'une entité à l'autre
> - Le getter `table` lève une erreur si la classe fille ne l'a pas
>   redéfini — c'est une façon d'imposer le contrat de manière vérifiable

### 4.d. La sécurité

> J'ai mis le paquet sur la sécurité :
> 1. **Mots de passe** : bcryptjs avec 10 rounds. J'ai choisi bcryptjs et pas
>    bcrypt natif parce que sur Alpine Linux, bcrypt impose un build C++ qui
>    fait planter l'image. bcryptjs est en JavaScript pur.
> 2. **Injection SQL** : prepared statements partout via les placeholders `?`
>    de mysql2. Aucune concaténation SQL dans tout le code.
> 3. **Sessions** : Express-session avec cookies `httpOnly`, `sameSite=lax`,
>    et `secure: true` en production (via la variable d'environnement
>    `NODE_ENV`)
> 4. **Session fixation** : `req.session.regenerate()` après chaque connexion
>    réussie pour générer un nouveau cookie de session
> 5. **Contrôle d'accès** : un middleware `exigePoste(...roles)` sur chaque
>    route à risque. Si quelqu'un d'autorisé "cuisine" essaie d'accéder à
>    `/hall/comptoir`, il prend un 403
> 6. **Transaction SQL** : la création d'une vague est encapsulée dans une
>    transaction `beginTransaction / commit / rollback`. Si une ligne plante
>    pendant l'enregistrement, on annule tout et on n'a pas de vague orpheline
>    en base

### 4.e. Les routes

> **API publique consommée par la borne** :
> - `GET /flux/carte` (option `?bloc=burgers`) — renvoie la carte
> - `POST /flux/vague` — enregistre une commande
>
> **Espace staff (avec session)** :
> - `GET /hall/connexion` + `POST /hall/connexion`
> - `GET /hall/sortie`
> - `GET /hall/bord`
> - `GET /hall/cuisine` + `POST /hall/cuisine/pousser` (admin, cuisine)
> - `GET /hall/comptoir` + `POST /hall/comptoir/quitter` (admin, comptoir)

### 4.f. Les tests

> J'ai mis en place 4 tests unitaires avec le runner natif `node --test` —
> pas besoin de Jest, c'est ce qui ressemble le plus à un "vrai" test sans
> ajouter une dépendance lourde. Ils vérifient :
> - les 4 états officiels d'une vague sont reconnus
> - un état inconnu est rejeté
> - seul le passage à `quittee` clôture la vague
> - les états sont dans le bon ordre
>
> Les tests passent en local et dans la CI.

---

## 5. Bloc 5 — DevOps (4 minutes)

> Le bloc 5 c'est l'orchestration Docker et la CI.

### 5.a. Le démarrage automatique

> Ma fierté sur ce bloc, c'est l'**entrypoint idempotent**. Quand on lance
> `docker compose up -d --build`, le conteneur back fait automatiquement :
>
> 1. **Attend** que MySQL réponde (boucle de ping avec timeout de 40 essais)
> 2. **Lance** `graine.js` qui crée les 3 comptes de démo. La requête SQL
>    utilise `ON DUPLICATE KEY UPDATE`, donc on peut rejouer le script sans
>    casser les données existantes
> 3. **Démarre** le serveur Express
>
> Résultat : pas besoin de `docker exec` manuel après le up. C'est tout-en-un.

### 5.b. Le Dockerfile multi-stage

```dockerfile
FROM node:20-alpine AS deps          # étape 1 : installer les deps prod
WORKDIR /app
COPY bloc2-backend/package.json ./
RUN npm install --omit=dev

FROM node:20-alpine                  # étape 2 : image finale légère
RUN addgroup -g 4200 pilote && adduser -D -H -u 4200 -G pilote pilote
WORKDIR /opt/back
COPY --chown=pilote:pilote --from=deps /app/node_modules ./node_modules
COPY --chown=pilote:pilote bloc2-backend/ ./
USER pilote
EXPOSE 8000
CMD ["sh", "entree.sh"]
```

> En production le conteneur tourne en utilisateur non-root (`pilote`,
> uid 4200), c'est important pour la sécurité runtime.

### 5.c. Les en-têtes nginx

> Le proxy nginx ajoute toujours :
> - `X-Frame-Options: SAMEORIGIN` — bloque le clickjacking
> - `X-Content-Type-Options: nosniff` — bloque le MIME sniffing
> - `Referrer-Policy: strict-origin-when-cross-origin`
> - `server_tokens off` — pour ne pas exposer la version de nginx
> - Compression gzip sur les types texte
> - Connexions HTTP/1.1 keepalive vers le back Node

### 5.d. Le pipeline CI (GitHub Actions)

```
  tester    ─►   fabriquer   ─►   expedier
  ────────       ─────────         ────────
  - lint JS      - docker          - sur tag v*
  - tests          compose build     enregistre le SHA
    unitaires    - les 2 images      en artifact
  - charge le      sont compilées
    schema sql
  - vérifie les
    tables
```

> 3 jobs qui s'enchaînent. La spécificité, c'est que le job `tester` monte
> vraiment une instance MySQL en service GitHub Actions, charge mon
> `schema.sql` dessus, et vérifie que les tables `pilote`, `saveur` et
> `vague` ont bien été créées — pas juste un lint syntaxique.
>
> Le job `expedier` se déclenche uniquement sur un tag `v*`. Pour l'instant
> il enregistre le SHA de la release dans un artifact. Le vrai déploiement
> SSH est en commentaire dans le YAML — il faudra le brancher quand j'aurai
> un VPS de prod.

### 5.e. Le réseau Docker

> Tout est isolé :
> - Réseau dédié `arriere_net`
> - Un seul port exposé sur l'hôte : `80:80` (le proxy)
> - La base n'est **pas** exposée publiquement, elle n'est joignable que
>   depuis le réseau interne
> - Healthcheck MySQL : le back ne démarre qu'une fois que la base répond
>   au ping (`condition: service_healthy`)
> - Secrets externalisés dans un `.env` (jamais commit, `.gitignore` en
>   place, `.env.example` documenté)

---

## 6. Démonstration (3 minutes)

> Je vais maintenant vous montrer la stack en marche :

**[1] Démarrage :**
```bash
cd bloc5-devops
cp .env.example .env
docker compose up -d --build
docker compose logs -f back     # on voit l'attente MySQL puis le démarrage
```

**[2] Connexion staff :**
- Ouvrir http://localhost/hall/connexion
- Login : `admin` / `wakdo2026`
- Le tableau de bord apparaît

**[3] Borne client :**
- Ouvrir http://localhost/ dans un autre onglet
- Choisir "Sur place"
- Composer un menu, ajuster les quantités au panier
- Valider avec le numéro 42

**[4] Côté cuisine :**
- Retourner sur http://localhost/hall/cuisine
- La nouvelle vague apparaît en état `captee`
- Cliquer "Lancer chauffe" → état `chauffe`
- Cliquer "Crier" → état `criee`

**[5] Côté comptoir :**
- http://localhost/hall/comptoir (en se reconnectant en `comptoir`)
- La vague est listée
- Cliquer "Faire quitter" → état `quittee` + timestamp `rendue_le`

---

## 7. Ce qui reste à faire (1 minute)

> Je ne prétends pas que le projet est parfait. Voici ce que je veux finir
> avant un vrai déploiement :
>
> 1. **RGPD** : ajouter une page mentions légales, une politique de
>    confidentialité, et permettre à l'utilisateur de consulter / supprimer
>    ses données
> 2. **Vrai déploiement SSH** : aujourd'hui le job `expedier` enregistre
>    juste un SHA, il faut le brancher sur un serveur réel avec
>    `appleboy/ssh-action`
> 3. **HTTPS** : ajouter un Caddy en amont ou un certbot
> 4. **Tests d'API** : ajouter `supertest` pour tester les routes Express
>    de bout en bout
> 5. **Maquette** : produire une vraie maquette Figma rétro-conçue pour
>    formaliser la direction artistique
> 6. **Validation payload** : utiliser Joi ou Zod pour valider plus en
>    détail le corps de `POST /flux/vague`

---

## 8. Conclusion (30 secondes)

> Pour résumer ce que j'ai appris sur ce projet :
> - **Bloc 1** : faire du vanilla JS qui tient la route sans framework
> - **Bloc 2** : l'héritage en POO, les prepared statements, les sessions
>   sécurisées, et l'importance des transactions
> - **Bloc 5** : Docker Compose, multi-stage builds, healthchecks, et
>   surtout l'idée d'un démarrage idempotent qui rejoue son `seed` sans
>   casser les données
>
> Si j'ai un conseil pour les apprentis qui passeront après moi : ne pas
> hésiter à choisir les bonnes briques techniques pour le bon problème.
> J'ai choisi bcryptjs plutôt que bcrypt natif parce que je savais que je
> serais sur Alpine — ce genre de petit choix, ça vous sauve 2 heures de
> debug Docker.
>
> Je suis prêt à répondre à vos questions, merci.

---

## Annexes — chiffres-clés à avoir en tête

| Élément | Valeur |
|---|---|
| Lignes de code total | ~1500 LOC |
| Tables MySQL | 4 |
| Index | 2 (sur `saveur.bloc` et `vague.etat`) |
| Routes publiques (API) | 2 (`/flux/carte`, `/flux/vague`) |
| Routes staff | 5 (connexion, bord, cuisine, comptoir, sortie) |
| Tests unitaires | 4 (passants) |
| Conteneurs Docker | 3 (proxy, back, bdd) |
| Port exposé | 1 (80) |
| Utilisateur non-root | `pilote` uid 4200/4201 |
| Jobs CI | 3 (tester / fabriquer / expedier) |
| Mot de passe démo | `wakdo2026` |
