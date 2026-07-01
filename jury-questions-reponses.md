# Q&A jury — Projet Wakdo (Thomas Lavol)
## Anticipation des questions du jury de certification RNCP 37805

Ce document liste les questions que le jury est susceptible de poser à
chaque étape de la soutenance, avec une réponse type que Thomas peut
adapter à l'oral. Les questions sont regroupées par bloc et par compétence.

---

# BLOC 1 — Frontend

## Q1.1 — Pourquoi du JavaScript vanilla et pas React/Vue ?

**Réponse :**
> Le cahier des charges parle d'une borne tactile simple avec un parcours
> linéaire : choisir un mode, ajouter au panier, valider. C'est trois pages
> et de l'état local. React aurait été surdimensionné pour ce besoin et
> aurait alourdi le bundle. Du vanilla suffit, c'est ce qui rend la page
> rapide à charger sur une borne qui peut être un terminal modeste.
> J'ai gardé une seule dépendance externe en CDN, Tippy.js, pour les
> info-bulles, parce que réécrire une lib d'info-bulles accessible aurait
> été du temps perdu.

## Q1.2 — Comment garantissez-vous que votre code est responsive ?

**Réponse :**
> J'ai deux media queries dans `css/style.css` : à 900px pour le passage
> tablette, et à 480px pour mobile. Sur la borne en mode tactile c'est
> du 1080p donc l'écran fixe est traité par les règles desktop. Je
> reconnais que le breakpoint 768px (tablette intermédiaire) n'est pas
> explicitement traité — c'est sur ma liste.

## Q1.3 — Comment l'utilisateur peut-il valider sa commande sans erreur ?

**Réponse :**
> Triple validation. Côté client je vérifie que :
> 1. Le panier n'est pas vide avant d'ouvrir le formulaire
> 2. Le numéro de retrait est un entier entre 1 et 999 (Number.isInteger)
> 3. Si le serveur renvoie autre chose que 201, je n'affiche pas le ticket
>    comme "validé" et j'affiche un message Tippy
>
> Côté serveur le payload est revérifié (présence de `appel`, `lignes`
> non vide). Si une des deux validations échoue, on ne crée pas de vague.

## Q1.4 — Et si l'utilisateur n'a pas de souris ? (accessibilité)

**Réponse :**
> Tous les boutons sont des `<button>` natifs donc focusables au clavier.
> J'ai mis des `aria-label` sur les boutons d'action principaux (sur place /
> à emporter) et des `aria-hidden="true"` sur les emojis décoratifs.
> Les messages d'erreur ont `role="alert"` pour que les lecteurs d'écran
> les annoncent automatiquement.
>
> Ce qu'il me manque : un focus trap dans les modaux pour pas que le Tab
> sorte du volet de composition. C'est sur ma liste avant la mise en prod.

---

# BLOC 2 — Back-end

## Q2.1 (C3.a) — Pourquoi exactement ces 4 tables ?

**Réponse :**
> Le cahier des charges parle de 3 entités métier : la carte (les produits),
> les utilisateurs staff, et les commandes. J'en ai 4 dans le modèle parce
> que je sépare `vague` (la commande globale) et `vague_ligne` (le détail).
>
> C'est une normalisation à 3FN classique : une commande contient N
> produits avec une quantité, donc relation 1-N. Si je mettais le détail
> dans un JSON dans la table `vague`, je perdrais la possibilité de
> faire des agrégations propres (combien de Big Tasty vendus aujourd'hui ?).

## Q2.2 (C3.b) — Pourquoi DECIMAL(6,2) et pas FLOAT pour les prix ?

**Réponse :**
> Parce que les prix sont des montants monétaires. FLOAT a des erreurs
> d'arrondi en virgule flottante : 0.1 + 0.2 ne fait pas 0.3 strictement.
> Sur de la comptabilité ça donne des écarts d'un centime sur des grosses
> additions. DECIMAL(6,2) garde une précision exacte. 6 chiffres au total,
> 2 après la virgule, ça couvre jusqu'à 9999.99 € — largement suffisant
> pour une commande de fast-food.

## Q2.3 (C3.b) — Pourquoi des ENUM ?

**Réponse :**
> J'ai deux ENUM : `canal` (sur_place / emporter) et `etat` (les 4 étapes
> du cycle d'une vague). C'est un domaine fermé connu à l'avance — il n'y
> aura jamais de troisième mode de service. ENUM me garantit l'intégrité
> au niveau de la base : impossible d'insérer une valeur invalide.
>
> Une référence vers une table `etats_possibles` aurait été plus extensible
> mais c'est de l'overengineering pour 4 valeurs qui ne bougent pas.

## Q2.4 (C3.c) — Comment optimisez-vous vos requêtes ?

**Réponse :**
> Trois choses :
> 1. **Prepared statements partout** via mysql2 — au-delà de la sécurité,
>    le plan d'exécution est mis en cache par MySQL, c'est plus rapide en
>    cas de requêtes répétées
> 2. **Index** sur les colonnes filtrées : `saveur.bloc` parce qu'on filtre
>    "donne-moi les burgers", et `vague.etat` parce que les écrans cuisine
>    et comptoir filtrent en permanence dessus
> 3. **Foreign keys avec ON DELETE CASCADE** sur `vague_ligne.vague_id` :
>    quand on supprime une vague, ses lignes partent automatiquement, pas
>    besoin d'une transaction explicite côté code

## Q2.5 (C3.d RGPD) — Quelles données personnelles stockez-vous ?

**Réponse :**
> Honnêtement, c'est mon point faible et je l'assume. Aujourd'hui je stocke :
> - Le pseudo des utilisateurs staff et leur hash bcrypt — ces deux-là
>   sont considérés comme données sensibles
> - Le contenu des commandes — pas d'identifiant client, juste un numéro
>   de retrait éphémère
>
> Ce qu'il manque :
> 1. Une page de mentions légales + politique de confidentialité
> 2. Une interface pour qu'un membre du staff puisse supprimer son compte
>    (droit à l'oubli)
> 3. Un journal d'accès aux données pour les audits
>
> C'est sur ma liste avant tout passage en production réelle.

## Q2.6 (C3.d) — Comment protégez-vous les mots de passe ?

**Réponse :**
> bcryptjs avec 10 rounds. Le hash est stocké dans la colonne `empreinte`,
> jamais le mot de passe en clair n'apparaît dans la base ni dans les logs.
>
> J'ai choisi **bcryptjs** plutôt que **bcrypt natif** parce que mon
> image Docker est sur Alpine Linux. bcrypt natif a besoin d'un compilateur
> C++ pour son binding, ce qui faisait planter le build de l'image.
> bcryptjs est en JavaScript pur, légèrement plus lent en théorie mais
> imperceptible à l'échelle d'un fast-food (10 logins/jour).

## Q2.7 (C4.b) — Comment gérez-vous les erreurs ?

**Réponse :**
> Trois niveaux :
> 1. **Validation** : avant la requête SQL, je vérifie le payload. Si invalide,
>    je renvoie un 400 avec un message d'erreur en JSON
> 2. **Transaction** : autour des écritures critiques (création de vague).
>    Si une ligne plante, `rollback` + 500 + message d'erreur. Pas de
>    données partielles en base
> 3. **catch global Express** : si une exception non rattrapée remonte,
>    Express renvoie 500. Je log l'erreur côté serveur avec `console.error`
>
> Pas de stack trace renvoyée au client, juste un message générique.

## Q2.8 (C4.c) — Expliquez votre héritage POO

**Réponse :**
> J'ai une classe abstraite **Tronc** qui factorise ce qui est commun
> à toutes mes entités :
>
> ```js
> class Tronc {
>     static get table() {
>         throw new Error('chaque entite doit declarer son getter "table"');
>     }
>     static async extraire() { return Veine.lire(`SELECT * FROM ${this.table}`); }
>     static async saisir(id) { ... }
>     async fixer() { throw new Error('fixer() doit etre redefini'); }
>     async purger() { ... }
> }
> ```
>
> Trois classes filles : `Saveur`, `Vague`, `Pilote`. Chacune redéfinit
> le getter `table` (sinon `extraire()` plante) et implémente son propre
> `fixer()` parce que les colonnes ne sont pas les mêmes.
>
> Le pattern intéressant ici c'est le **late static binding** : quand
> j'appelle `Saveur.extraire()`, c'est `Saveur.table` qui est lu, pas
> `Tronc.table`. C'est la magie du `this.table` dans une méthode statique
> de la classe parente.

## Q2.9 (C4.c) — Et les namespaces ? Vous n'avez pas mis d'autoloader ?

**Réponse :**
> En Node, l'équivalent des namespaces ce sont les modules ES (`import` /
> `export`). Chaque classe est un module séparé. Pas besoin d'autoloader
> comme en PHP avec Composer — Node fait le chargement à la demande.
>
> Si la question porte sur l'aspect PSR-4 PHP, je n'ai effectivement pas
> de namespace au sens PHP du terme, parce que je suis sur Node. Mais le
> principe d'organisation est respecté : un fichier = un export.

## Q2.10 (C4.d MVC) — C'est vraiment du MVC ?

**Réponse :**
> Honnêtement, c'est du MVC "léger" plutôt que strict. J'ai :
> - **Modèle** : les classes dans `tronc/` qui gèrent toute la persistance
> - **Vue** : les templates dans `hall/` qui rendent du HTML
> - **Contrôleur** : pour l'instant, les routes Express dans `serveur.js`
>   font à la fois la logique métier et la composition de la vue
>
> Si je voulais du MVC strict, je sortirais les handlers Express dans des
> fichiers `controleurs/cuisine.js`, `controleurs/comptoir.js`. C'est sur
> ma liste de refactoring après l'oral.

## Q2.11 (C4.e) — Comment authentifiez-vous l'utilisateur ?

**Réponse :**
> Flow classique :
> 1. POST `/hall/connexion` avec `pseudo` et `mdp`
> 2. `Pilote.entrer(pseudo, mdp)` cherche le pseudo en base, récupère le hash,
>    et fait `bcrypt.compare` sur le mdp clair vs le hash
> 3. Si OK, j'appelle `req.session.regenerate()` pour générer un nouvel ID
>    de session (anti session fixation). Je stocke dans la session :
>    `pilote_id`, `pseudo`, `poste`
> 4. Les routes protégées passent par le middleware `exigeSession` qui
>    vérifie `req.session.pilote_id`, et `exigePoste(...roles)` qui vérifie
>    le rôle
> 5. Les cookies sont `httpOnly` (inaccessibles en JS, contre XSS),
>    `sameSite=lax` (contre CSRF basique), et `secure: true` en prod (HTTPS)

## Q2.12 (C4.e) — Et si quelqu'un essaie une injection SQL ?

**Réponse :**
> Impossible avec le code actuel. Toutes les requêtes passent par
> `Veine.lire(sql, params)` ou `Veine.ecrire(sql, params)` qui font un
> `.execute(sql, params)` mysql2. Les placeholders `?` sont escapés par
> le driver, pas par concaténation.
>
> Exemple :
> ```js
> Veine.lire('SELECT * FROM saveur WHERE bloc = ?', [bloc])
> ```
> Si quelqu'un passe `bloc = "'; DROP TABLE saveur;--"`, mysql2 escape la
> chaîne et la passe comme une valeur, pas comme du SQL.

## Q2.13 (C4.f Git) — Comment travailliez-vous avec Git ?

**Réponse à adapter selon votre vrai workflow Git, exemple :**
> J'ai travaillé en solo sur ce projet mais j'ai utilisé Git proprement :
> une branche `main` pour les versions stables, des branches `feat/...`
> pour chaque fonctionnalité, et je merge après avoir vérifié que les
> tests passent. Mes messages de commit suivent le format Conventional
> Commits (`feat:`, `fix:`, `chore:`).
>
> Si vous voulez voir mon historique, `git log --oneline --graph` montre
> bien le déroulé.

## Q2.14 (C4.g) — Comment testez-vous ?

**Réponse :**
> J'ai 4 tests unitaires natifs avec `node --test` (le runner intégré à
> Node 20). Ils couvrent le cycle des états d'une vague :
> 1. Les 4 états officiels sont reconnus
> 2. Un état inconnu est rejeté
> 3. Seul `quittee` clôture la vague (`rendue_le` rempli)
> 4. Les états sont dans le bon ordre
>
> Les tests passent en local (`npm test`) **et** en CI dans le job `tester`.
>
> Ce qui manque : des tests d'intégration sur l'API (avec supertest), et
> des tests end-to-end (Playwright). C'est sur ma roadmap.

## Q2.15 — Si je veux ajouter une 4e étape dans le cycle d'une vague, comment je fais ?

**Réponse :**
> Trois endroits à modifier :
> 1. Le schéma SQL : ajouter la valeur dans `ENUM('captee','chauffe','criee','quittee', 'nouvelleEtape')`
> 2. La constante `ETATS` dans `tronc/Vague.js`
> 3. Si l'étape doit déclencher un timestamp (comme `rendue_le`), adapter
>    la méthode `pousser()`
>
> Plus le test unitaire qui liste les états, pour qu'il passe en CI.

---

# BLOC 5 — DevOps

## Q5.1 — Pourquoi Docker Compose et pas Kubernetes ?

**Réponse :**
> Docker Compose est largement suffisant pour un fast-food avec une
> instance. Kubernetes apporte de la valeur pour de l'orchestration
> multi-nœud avec auto-scaling, ce qui n'est pas le besoin ici.
>
> Si demain on passe à 100 restaurants avec des pics de charge, on pourra
> migrer vers K8s, mais ce serait surdimensionner aujourd'hui. Le compose
> file que j'ai écrit serait aussi le point de départ d'un manifest K8s
> via `kompose convert`.

## Q5.2 — Pourquoi 3 services et pas 1 image monolithique ?

**Réponse :**
> Séparation des responsabilités :
> - **proxy nginx** sert les statiques (la borne) et fait du reverse proxy.
>   Si je dois monter un autre back, je modifie juste sa conf
> - **back Node** est focalisé sur la logique métier. Pas de fichiers à
>   servir, juste du HTTP
> - **MySQL** est en image officielle, mise à jour indépendamment
>
> Si demain je veux remplacer Node par PHP, je change juste le service
> `back`, le reste tourne pareil. C'est la philosophie "un service = un
> processus".

## Q5.3 — Expliquez votre entrypoint `entree.sh`

**Réponse :**
> C'est ma pièce maîtresse côté DevOps. Quand on lance `docker compose up`,
> l'ordre n'est pas garanti : le back peut démarrer avant que MySQL soit
> prêt à accepter des connexions. Résultat : un crash à l'init.
>
> Mon `entree.sh` fait :
> 1. Une boucle de ping MySQL (jusqu'à 40 essais, 2 secondes entre chaque)
> 2. Lance `graine.js` pour créer les 3 comptes de démo. Le SQL utilise
>    `ON DUPLICATE KEY UPDATE`, donc on peut le rejouer 100 fois sans
>    casser les données existantes (idempotent)
> 3. Démarre le serveur Express
>
> Conséquence : pas besoin de `docker exec` manuel après le up. C'est
> tout automatique. Et si le conteneur redémarre (mise à jour, plantage,
> nouvelle config), il reprend proprement.
>
> En complément côté Compose, j'ai un `healthcheck` sur MySQL et
> `depends_on: condition: service_healthy` sur le back, donc Docker attend
> aussi la santé de la base avant de démarrer le back.

## Q5.4 — Vos secrets, comment vous les gérez ?

**Réponse :**
> Trois principes :
> 1. **Fichier `.env`** : contient les vraies valeurs (mots de passe MySQL,
>    secret de session). Listé dans `.gitignore`, donc jamais commit
> 2. **Fichier `.env.example`** : versionné, contient des valeurs factices
>    pour montrer la structure
> 3. **Le compose** lit les variables depuis `.env` automatiquement via
>    `${DB_ROOT}`, `${SESSION_CLE}`, etc.
>
> En prod, on remplace `.env` par les vrais secrets (de préférence injectés
> par un gestionnaire de secrets type Vault ou les secrets GitHub Actions
> pour la CI). Ils ne touchent jamais le filesystem du serveur.

## Q5.5 — Pourquoi utilisateur non-root dans les conteneurs ?

**Réponse :**
> C'est une bonne pratique de sécurité runtime. Si un attaquant réussit
> à exécuter du code dans mon conteneur (via une faille applicative),
> il sera limité par les permissions de l'utilisateur `pilote` (uid 4200),
> pas par celles de root.
>
> Concrètement il ne pourra pas :
> - Modifier les binaires système (`/usr/bin/...`)
> - Écouter sur les ports < 1024
> - Monter des filesystems
> - Charger des modules kernel
>
> C'est une couche de défense en profondeur. Même si elle ne suffit pas
> seule, combinée avec le réseau isolé et les en-têtes nginx, ça réduit
> drastiquement la surface d'attaque.

## Q5.6 — Pourquoi multi-stage Dockerfile ?

**Réponse :**
> Pour avoir une image finale plus petite. L'étape 1 (`deps`) installe
> les `node_modules` de production avec `npm install --omit=dev`. L'étape 2
> copie seulement les `node_modules` produits, sans le cache npm, sans
> les fichiers temporaires de l'install, sans les dev dependencies.
>
> Résultat typique : on passe de ~400 MB à ~150 MB. Moins lourd à
> télécharger, moins lourd à scanner par les outils de sécurité, moins
> de surface d'attaque potentielle (moins de binaires inutiles dans
> l'image finale).

## Q5.7 — Votre CI tourne comment ?

**Réponse :**
> 3 jobs en pipeline sur GitHub Actions :
>
> **Job 1 — tester :**
> - Linte la syntaxe JS du back avec `node --check`
> - Vérifie que `bloc1-frontend/index.html` existe
> - Installe les deps de prod du back (`npm install --omit=dev`)
> - Lance les tests unitaires (`node --test tests/`)
> - Monte un MySQL en service GitHub Actions
> - Charge mon `schema.sql` dessus
> - Vérifie que les 3 tables principales sont créées (`pilote`, `saveur`,
>   `vague`) avec `grep -q`
>
> **Job 2 — fabriquer :**
> - Setup Docker Buildx
> - Lance `docker compose build` avec des variables d'env factices
>
> **Job 3 — expedier :**
> - Déclenché uniquement sur tag `v*`
> - Sauvegarde le SHA du commit dans un fichier `release.txt`
> - L'envoie en artifact GitHub Actions
> - Le vrai bloc SSH avec `appleboy/ssh-action` est en commentaire en
>   attendant un serveur de prod

## Q5.8 — Et si la CI échoue ?

**Réponse :**
> Le pipeline est en chaîne via `needs:`. Si `tester` échoue, `fabriquer`
> ne se lance pas. Si `fabriquer` échoue, `expedier` non plus. Donc on
> ne peut pas merger une PR qui casse les tests ou qui ne build pas.
>
> Pour les pull requests, j'ai branché le workflow sur `pull_request:
> branches: [ main ]`, donc chaque PR doit passer la CI avant d'être
> mergée. C'est la branche main qui est protégée.

## Q5.9 — Et le rollback ?

**Réponse :**
> J'assume : pas de rollback automatique aujourd'hui. C'est volontaire
> parce que :
> 1. Je n'ai pas encore de serveur de prod réel, donc pas de notion de
>    "version actuellement déployée"
> 2. Implémenter un vrai rollback avec ssh-action + un système de tags
>    git "stable" prend du temps, je préférais soigner d'autres aspects
>    (l'entrée idempotente notamment)
>
> Si je devais le faire, je :
> 1. Stockerais le SHA de la version actuelle dans un fichier sur le
>    serveur (`/srv/wakdo/sha-stable.txt`)
> 2. À chaque déploiement, sauvegarderais l'ancien SHA
> 3. Aurais un workflow GitHub Actions `rollback.yml` déclenché
>    manuellement qui ferait `git checkout` sur l'ancien SHA et
>    `docker compose up -d --build`

## Q5.10 — Comment scalez-vous si demain c'est utilisé par 100 magasins ?

**Réponse :**
> Plusieurs leviers :
>
> 1. **Vertical** : augmenter les ressources du serveur. Suffit pour un
>    fast-food unique
> 2. **Horizontal applicatif** : mettre plusieurs conteneurs `back` derrière
>    un load balancer. Express + sessions classiques ne sont pas
>    stateless donc il faudrait :
>    - Soit migrer les sessions vers Redis (via `connect-redis`)
>    - Soit utiliser des JWT stateless
> 3. **Base de données** : 100 magasins génèrent peut-être 10k commandes/
>    jour, MySQL 8 sur du matériel correct tient sans souci. Si vraiment
>    on dépasse, on passe en réplication master/slave (lectures sur les
>    réplicas)
> 4. **Cache** : la carte (`/flux/carte`) est lue beaucoup plus qu'écrite,
>    on pourrait la cacher en Redis ou la pré-générer en JSON statique
>
> Mais ce serait du surdimensionnement pour le besoin actuel.

## Q5.11 — Et l'HTTPS ?

**Réponse :**
> Pas en place dans la stack Docker actuelle, et j'assume. La logique :
> en production réelle, je mettrais un reverse proxy amont (type **Caddy**
> avec ACME automatique, ou nginx + certbot) sur l'hôte, devant mon Docker
> Compose. Le Caddy gérerait le certificat Let's Encrypt et terminerait
> le TLS, puis ferait un proxy_pass HTTP vers mon nginx interne sur le
> port 80.
>
> C'est plus propre que de mettre Caddy dans le compose : ça permet de
> reverse-proxy plusieurs applications sur le même VPS avec un seul
> certificat manager.

---

# Questions transverses

## QT.1 — Combien de temps avez-vous mis sur ce projet ?

**Réponse à adapter, exemple :**
> [X semaines]. Avec une répartition à peu près :
> - 30% sur le bloc 2 (le plus dense)
> - 25% sur le bloc 5 (Docker + CI)
> - 20% sur le bloc 1 (front)
> - 15% sur la documentation et les READMEs
> - 10% sur les corrections et le polish final

## QT.2 — Qu'est-ce qui a été le plus dur ?

**Réponse :**
> Honnêtement, le `entree.sh` idempotent. Au début j'avais un crash
> régulier au démarrage parce que le back essayait de se connecter à
> MySQL avant qu'il soit prêt. J'ai essayé plusieurs approches :
> - `depends_on` simple (insuffisant — il dit juste "le conteneur est lancé",
>   pas "il accepte les connexions")
> - `wait-for-it.sh` (script bash classique, mais il ne fait que vérifier
>   le port TCP, pas que MySQL est vraiment prêt)
> - Healthcheck + `condition: service_healthy` (ça marche mais ça ne couvre
>   pas le seed des comptes)
>
> Au final j'ai écrit mon propre script qui combine ping MySQL applicatif
> + seed des comptes + démarrage. C'est ce qui m'a fait le plus
> progresser sur Docker.

## QT.3 — Si vous deviez refaire le projet, qu'est-ce que vous changeriez ?

**Réponse :**
> 1. **Commencer par une vraie maquette Figma** — j'ai trop attaqué le code
>    directement, j'ai dû refactorer mon HTML plusieurs fois
> 2. **Sortir les contrôleurs Express dans des fichiers séparés** — pour
>    avoir un MVC plus strict
> 3. **Mettre supertest dès le début** — j'ai des tests unitaires mais
>    pas de tests d'API, c'est dommage
> 4. **Penser RGPD dès la conception** — j'aurais ajouté les pages de
>    mentions légales en même temps que la connexion staff
> 5. **Un Caddy en amont avec letsencrypt** dès le bloc 5, pour avoir du
>    HTTPS dès la première démo

## QT.4 — Si vous deviez ajouter une fonctionnalité maintenant, qu'est-ce que ce serait ?

**Réponse :**
> Un **écran historique** dans le back-office, qui montre toutes les vagues
> `quittee` du jour avec leur durée totale (de `debut_le` à `rendue_le`).
> Ça permettrait au manager de voir où sont les goulots d'étranglement —
> est-ce que c'est la cuisine qui traîne, ou le comptoir qui n'annonce
> pas assez vite ?
>
> Techniquement c'est juste un nouvel écran `/hall/historique` avec une
> requête SQL et un nouveau template. Une heure de boulot.

## QT.5 — Avez-vous utilisé de l'IA pour ce projet ?

**Réponse honnête à adapter :**
> [Soyez transparent. Le jury préfère un candidat honnête qui a utilisé
> de l'IA comme outil d'apprentissage à un candidat qui ment.]
>
> J'ai utilisé Copilot / ChatGPT comme un assistant pour :
> - M'aider à débugger des erreurs spécifiques
> - Me suggérer des patterns que je ne connaissais pas (ex: late static
>   binding en JS)
> - Relire ma documentation
>
> Mais le code, les choix d'architecture (entree.sh, bcryptjs, le cycle
> des vagues), c'est moi. Si vous me demandez n'importe quelle ligne du
> projet, je peux vous expliquer pourquoi elle est là.

---

# Astuces générales pour l'oral

1. **Apportez votre laptop chargé + un adaptateur HDMI** : la démo doit
   marcher du premier coup. Faites un test `docker compose up -d --build`
   la veille pour valider que tout passe.

2. **Préparez un screenshot ou une vidéo** de fallback au cas où le wifi
   ne marche pas / le pc plante.

3. **Ne récitez pas votre script** : utilisez-le comme une boussole, pas
   comme un téléprompteur. Le jury préfère du naturel.

4. **Quand vous ne savez pas, dites-le** : "Je ne suis pas sûr, mais je
   pense que..." est mille fois mieux qu'une réponse inventée.

5. **Connaissez vos chiffres-clés** :
   - 4 tables, 2 index, 4 tests unitaires
   - 3 conteneurs Docker, 1 port exposé
   - bcryptjs 10 rounds
   - Utilisateur non-root uid 4200
   - 3 jobs CI

6. **Préparez un bouquet de questions à poser au jury à la fin** :
   - "Selon vous, quelle est la priorité technique à attaquer en premier
     pour amener ce projet en production ?"
   - "Avez-vous des recommandations sur le pattern MVC qu'on m'apprend
     dans la formation ?"
   - Ça montre que vous voulez progresser.

Bonne soutenance.
