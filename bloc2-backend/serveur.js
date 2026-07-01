// serveur.js - point d'entree du back wakdo
// expose :
//  - /flux/* : API JSON consommee par la borne (bloc 1)
//  - /hall/* : ecrans staff (cuisine + comptoir) avec session

import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Veine } from './tronc/Veine.js';
import { Saveur } from './tronc/Saveur.js';
import { Vague } from './tronc/Vague.js';
import { Pilote } from './tronc/Pilote.js';

import * as pageConnexion from './hall/connexion.js';
import * as pageBord      from './hall/bord.js';
import * as pageCuisine   from './hall/cuisine.js';
import * as pageComptoir  from './hall/comptoir.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const SECRET = process.env.SESSION_SECRET;
if (!SECRET && process.env.NODE_ENV === 'production') {
    console.error('SESSION_SECRET manquant en prod, arret');
    process.exit(1);
}
app.use(session({
    secret: SECRET || 'dev-secret-a-changer',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
}));

// statique du CSS des ecrans staff
app.use('/hall/design', express.static(path.join(__dirname, 'design')));

function exigeSession(req, res, next) {
    if (req.session.pilote_id) return next();
    return res.redirect('/hall/connexion');
}
function exigePoste(...postes) {
    return (req, res, next) =>
        postes.includes(req.session.poste) ? next() : res.status(403).send('acces refuse');
}

// ============================================================
//  flux (API publique consommee par la borne)
// ============================================================

app.get('/flux/carte', async (req, res) => {
    try {
        const b = req.query.bloc;
        const data = b ? await Saveur.parBloc(b) : await Saveur.carte();
        res.json(data);
    } catch (e) {
        console.error('GET /flux/carte', e.message);
        res.status(500).json({ erreur: 'lecture impossible' });
    }
});

app.post('/flux/vague', async (req, res) => {
    const { appel, canal, montant, lignes } = req.body || {};

    if (!appel || !Array.isArray(lignes) || lignes.length === 0) {
        return res.status(400).json({ erreur: 'vague invalide' });
    }

    const cnx = await Veine.pool().getConnection();
    try {
        await cnx.beginTransaction();

        const [r1] = await cnx.execute(
            `INSERT INTO vague (appel, canal, montant, etat)
             VALUES (?, ?, ?, 'captee')`,
            [Number(appel), canal === 'emporter' ? 'emporter' : 'sur_place', Number(montant) || 0]
        );
        const vagueId = r1.insertId;

        for (const l of lignes) {
            await cnx.execute(
                `INSERT INTO vague_ligne (vague_id, nom, cout, quantite) VALUES (?, ?, ?, ?)`,
                [
                    vagueId,
                    String(l.nom || 'item'),
                    Number(l.cout) || 0,
                    Number(l.quantite) || 1
                ]
            );
        }

        await cnx.commit();
        res.status(201).json({
            ok: true,
            vague_id: vagueId,
            attente: Math.floor(Math.random() * 8) + 5
        });
    } catch (e) {
        await cnx.rollback();
        console.error('POST /flux/vague', e.message);
        res.status(500).json({ erreur: 'enregistrement impossible' });
    } finally {
        cnx.release();
    }
});

// ============================================================
//  hall (espace staff avec session)
// ============================================================

app.get('/hall/connexion', (req, res) => {
    res.send(pageConnexion.rendre());
});

app.post('/hall/connexion', async (req, res) => {
    const { pseudo, mdp } = req.body || {};
    const p = await Pilote.entrer(pseudo || '', mdp || '');
    if (!p) {
        return res.status(401).send(pageConnexion.rendre('Identifiants incorrects.'));
    }
    req.session.regenerate((err) => {
        if (err) return res.status(500).send('erreur session');
        req.session.pilote_id = p.id;
        req.session.pseudo    = p.pseudo;
        req.session.poste     = p.poste;
        res.redirect('/hall/bord');
    });
});

app.get('/hall/sortie', (req, res) => {
    req.session.destroy(() => res.redirect('/hall/connexion'));
});

app.get('/hall/bord', exigeSession, (req, res) => {
    res.send(pageBord.rendre(req.session.pseudo, req.session.poste));
});

app.get('/hall/cuisine',
    exigeSession, exigePoste('admin', 'cuisine'),
    async (req, res) => {
        const vagues = await Vague.pourCuisine();
        for (const v of vagues) v.detail = await Vague.lignes(v.id);
        res.send(pageCuisine.rendre(req.session.pseudo, vagues));
    }
);

app.post('/hall/cuisine/pousser',
    exigeSession, exigePoste('admin', 'cuisine'),
    async (req, res) => {
        const ligne = await Vague.saisir(Number(req.body.id));
        if (ligne) {
            const v = new Vague(ligne);
            const vers = req.body.vers;
            if (['chauffe', 'criee'].includes(vers)) await v.pousser(vers);
        }
        res.redirect('/hall/cuisine');
    }
);

app.get('/hall/comptoir',
    exigeSession, exigePoste('admin', 'comptoir'),
    async (req, res) => {
        const vagues = await Vague.pourComptoir();
        res.send(pageComptoir.rendre(req.session.pseudo, vagues));
    }
);

app.post('/hall/comptoir/quitter',
    exigeSession, exigePoste('admin', 'comptoir'),
    async (req, res) => {
        const ligne = await Vague.saisir(Number(req.body.id));
        if (ligne && ligne.etat === 'criee') {
            const v = new Vague(ligne);
            await v.pousser('quittee');
        }
        res.redirect('/hall/comptoir');
    }
);

app.get('/', (req, res) => res.redirect('/hall/connexion'));

const PORT = Number(process.env.PORT) || 8000;
app.listen(PORT, () => console.log(`back wakdo - http://localhost:${PORT}`));
