// Vague.js - une commande client
// cycle : captee -> chauffe -> criee -> quittee
// la "criee" c'est le moment ou le cuisinier annonce la commande au comptoir

import { Veine } from './Veine.js';
import { Tronc } from './Tronc.js';

const ETATS = ['captee', 'chauffe', 'criee', 'quittee'];

export class Vague extends Tronc {

    static get table() { return 'vague'; }

    constructor(d = {}) {
        super(d);
        this.id        = d.id;
        this.appel     = d.appel;
        this.canal     = d.canal ?? 'sur_place';
        this.montant   = Number(d.montant) || 0;
        this.etat      = d.etat ?? 'captee';
        this.debut_le  = d.debut_le;
        this.rendue_le = d.rendue_le;
    }

    static get etatsValides() { return [...ETATS]; }

    // vagues a traiter en cuisine
    static async pourCuisine() {
        return Veine.lire(
            `SELECT * FROM vague
             WHERE etat IN ('captee','chauffe')
             ORDER BY debut_le ASC`
        );
    }

    // vagues criees (a remettre au comptoir)
    static async pourComptoir() {
        return Veine.lire(
            `SELECT * FROM vague
             WHERE etat = 'criee'
             ORDER BY debut_le ASC`
        );
    }

    static async lignes(vagueId) {
        return Veine.lire(
            `SELECT nom, cout, quantite FROM vague_ligne WHERE vague_id = ?`,
            [vagueId]
        );
    }

    async fixer() {
        if (this.id) {
            await Veine.ecrire(
                `UPDATE vague SET appel=?, canal=?, montant=?, etat=? WHERE id=?`,
                [this.appel, this.canal, this.montant, this.etat, this.id]
            );
        } else {
            const r = await Veine.ecrire(
                `INSERT INTO vague (appel, canal, montant, etat) VALUES (?, ?, ?, ?)`,
                [this.appel, this.canal, this.montant, this.etat]
            );
            this.id = r.insertId;
        }
        return this.id;
    }

    // fait avancer la vague. quittee -> stamp rendue_le = NOW()
    async pousser(vers) {
        if (!ETATS.includes(vers)) return;
        if (vers === 'quittee') {
            await Veine.ecrire(
                'UPDATE vague SET etat = ?, rendue_le = NOW() WHERE id = ?',
                [vers, this.id]
            );
        } else {
            await Veine.ecrire(
                'UPDATE vague SET etat = ? WHERE id = ?',
                [vers, this.id]
            );
        }
        this.etat = vers;
    }

    static async ajouterLigne(vagueId, nom, cout, quantite = 1) {
        await Veine.ecrire(
            `INSERT INTO vague_ligne (vague_id, nom, cout, quantite) VALUES (?, ?, ?, ?)`,
            [vagueId, nom, cout, quantite]
        );
    }
}
