// Saveur.js - un produit de la carte (menu, burger, frite, sauce...)

import { Veine } from './Veine.js';
import { Tronc } from './Tronc.js';

export class Saveur extends Tronc {

    static get table() { return 'saveur'; }

    constructor(d = {}) {
        super(d);
        this.id        = d.id;
        this.nom       = d.nom ?? '';
        this.bloc      = d.bloc ?? '';
        this.cout      = Number(d.cout) || 0;
        this.image     = d.image ?? null;
        this.sur_carte = d.sur_carte ?? 1;
    }

    // toute la carte active, range par bloc puis par nom
    static async carte() {
        return Veine.lire(
            `SELECT id, nom, bloc, cout, image
             FROM saveur
             WHERE sur_carte = 1
             ORDER BY bloc, nom`
        );
    }

    // filtre par bloc (?bloc=burgers)
    static async parBloc(bloc) {
        return Veine.lire(
            `SELECT id, nom, bloc, cout, image
             FROM saveur
             WHERE bloc = ? AND sur_carte = 1
             ORDER BY nom`,
            [bloc]
        );
    }

    async fixer() {
        if (this.id) {
            await Veine.ecrire(
                `UPDATE saveur SET nom=?, bloc=?, cout=?, image=?, sur_carte=? WHERE id=?`,
                [this.nom, this.bloc, this.cout, this.image, this.sur_carte, this.id]
            );
        } else {
            const r = await Veine.ecrire(
                `INSERT INTO saveur (nom, bloc, cout, image, sur_carte) VALUES (?, ?, ?, ?, ?)`,
                [this.nom, this.bloc, this.cout, this.image, this.sur_carte]
            );
            this.id = r.insertId;
        }
        return this.id;
    }
}
