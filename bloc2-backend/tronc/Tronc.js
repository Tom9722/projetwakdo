// Tronc.js - classe mere abstraite
// j'ai factorise les 2 lectures (extraire = tout, saisir = par id) et la
// suppression (purger) qui se repetaient partout. Le fixer (save) reste a
// chaque fille parce que les colonnes ne sont pas pareilles d'une entite
// a l'autre - j'avais essaye une boucle generique sur Object.entries mais
// c'etait moins clair pour debugger.

import { Veine } from './Veine.js';

export class Tronc {

    static get table() {
        throw new Error('chaque entite doit declarer son getter "table"');
    }

    constructor(donnees = {}) {
        Object.assign(this, donnees);
    }

    static async extraire() {
        return Veine.lire(`SELECT * FROM ${this.table}`);
    }

    static async saisir(id) {
        const rows = await Veine.lire(
            `SELECT * FROM ${this.table} WHERE id = ?`, [id]
        );
        return rows[0] || null;
    }

    // chaque fille definit son propre fixer()
    async fixer() {
        throw new Error('fixer() doit etre redefini dans la classe fille');
    }

    async purger() {
        if (!this.id) return;
        await Veine.ecrire(
            `DELETE FROM ${this.constructor.table} WHERE id = ?`, [this.id]
        );
    }
}
