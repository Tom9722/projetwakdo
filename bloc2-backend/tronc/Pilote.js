// Pilote.js - un compte du staff
// poste : admin (acces a tout), cuisine, comptoir
// mot de passe en bcryptjs dans la colonne empreinte

import { Veine } from './Veine.js';
import { Tronc } from './Tronc.js';
import bcrypt from 'bcryptjs';

export class Pilote extends Tronc {

    static get table() { return 'pilote'; }

    constructor(d = {}) {
        super(d);
        this.id        = d.id;
        this.pseudo    = d.pseudo ?? '';
        this.empreinte = d.empreinte ?? '';
        this.poste     = d.poste ?? '';
    }

    static async parPseudo(pseudo) {
        const rows = await Veine.lire(
            'SELECT * FROM pilote WHERE pseudo = ? LIMIT 1', [pseudo]
        );
        return rows[0] ? new Pilote(rows[0]) : null;
    }

    // pseudo + mdp clair => instance Pilote ou null
    static async entrer(pseudo, clair) {
        const p = await Pilote.parPseudo(pseudo);
        if (!p) return null;
        const ok = await bcrypt.compare(clair, p.empreinte);
        return ok ? p : null;
    }

    static async empreindre(clair) {
        return bcrypt.hash(clair, 10);
    }

    async fixer() {
        if (this.id) {
            await Veine.ecrire(
                'UPDATE pilote SET pseudo=?, empreinte=?, poste=? WHERE id=?',
                [this.pseudo, this.empreinte, this.poste, this.id]
            );
        } else {
            const r = await Veine.ecrire(
                'INSERT INTO pilote (pseudo, empreinte, poste) VALUES (?, ?, ?)',
                [this.pseudo, this.empreinte, this.poste]
            );
            this.id = r.insertId;
        }
        return this.id;
    }
}
