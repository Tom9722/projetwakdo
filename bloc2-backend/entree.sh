#!/bin/sh
# point d'entree du conteneur back
# 1) on attend que MySQL reponde
# 2) on lance graine.js (idempotent, ON DUPLICATE KEY)
# 3) on demarre serveur.js
# Thomas - bloc 2

set -e

ATTENTE=0
MAX=40

echo "wakdo back - attente de la base ($DB_HOTE)..."
while ! node -e "
import('mysql2/promise').then(async m => {
    try {
        const c = await m.default.createConnection({
            host: process.env.DB_HOTE,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_MDP,
            database: process.env.DB_BASE
        });
        await c.ping();
        await c.end();
        process.exit(0);
    } catch (e) { process.exit(1); }
})" 2>/dev/null
do
    ATTENTE=$((ATTENTE + 1))
    if [ "$ATTENTE" -ge "$MAX" ]; then
        echo "wakdo back - base indisponible apres $MAX essais, j'abandonne"
        exit 1
    fi
    sleep 2
done

echo "wakdo back - base prete, mise en place des comptes..."
node graine.js || echo "graine.js a renvoye une erreur - on continue (deja init ?)"

echo "wakdo back - demarrage du serveur"
exec node serveur.js
