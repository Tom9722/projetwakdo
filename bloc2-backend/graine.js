// graine.js - cree ou met a jour les 3 comptes de demo
// mdp commun : wakdo2026 (bcryptjs 10 rounds au moment de l'insert)
// idempotent grace au ON DUPLICATE KEY UPDATE
// usage : node graine.js  (ou npm run comptes)

import { Veine } from './tronc/Veine.js';
import { Pilote } from './tronc/Pilote.js';

const ROLES = [
    { pseudo: 'admin',    poste: 'admin' },
    { pseudo: 'cuisine',  poste: 'cuisine' },
    { pseudo: 'comptoir', poste: 'comptoir' }
];

const MDP = 'wakdo2026';

async function main() {
    const empreinte = await Pilote.empreindre(MDP);

    for (const c of ROLES) {
        await Veine.ecrire(
            `INSERT INTO pilote (pseudo, empreinte, poste)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE empreinte = VALUES(empreinte), poste = VALUES(poste)`,
            [c.pseudo, empreinte, c.poste]
        );
        console.log(`> compte pret : ${c.pseudo} (${c.poste})`);
    }
    console.log(`mdp commun : ${MDP}`);
    process.exit(0);
}

main().catch(e => { console.error('erreur :', e.message); process.exit(1); });
