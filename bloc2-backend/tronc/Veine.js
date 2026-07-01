// Veine.js - pool de connexion MySQL (singleton)
// on ouvre une fois le pool puis chaque requete y emprunte une co
// j'ai mis le helper directement dans la classe pour pas multiplier les imports

import mysql from 'mysql2/promise';

let bassin = null;

export class Veine {

    static pool() {
        if (bassin === null) {
            bassin = mysql.createPool({
                host:     process.env.DB_HOTE || '127.0.0.1',
                port:     Number(process.env.DB_PORT) || 3306,
                user:     process.env.DB_USER || 'root',
                password: process.env.DB_MDP  || '',
                database: process.env.DB_BASE || 'wakdo_arriere',
                waitForConnections: true,
                connectionLimit: 10
            });
        }
        return bassin;
    }

    // select rapide qui rend juste les lignes
    static async lire(sql, params = []) {
        const [rows] = await Veine.pool().execute(sql, params);
        return rows;
    }

    // insert/update/delete qui rend tout le result (pour insertId)
    static async ecrire(sql, params = []) {
        const [r] = await Veine.pool().execute(sql, params);
        return r;
    }
}
