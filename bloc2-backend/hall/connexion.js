import { esc, squelette } from './_base.js';

export function rendre(messageErreur = null) {
    const alerte = messageErreur
        ? `<p class="signal" role="alert">${esc(messageErreur)}</p>`
        : '';
    return squelette('Connexion', `
<main class="seuil">
    <div class="cellule">
        <p class="ecusson">Wakdo</p>
        <h1>Espace arriere</h1>
        ${alerte}
        <form method="post" action="/hall/connexion">
            <label>Pseudo
                <input type="text" name="pseudo" autocomplete="username" required autofocus>
            </label>
            <label>Mot de passe
                <input type="password" name="mdp" autocomplete="current-password" required>
            </label>
            <button type="submit">Entrer</button>
        </form>
        <p class="aide">Demo (mdp <code>wakdo2026</code>) :
            <code>admin</code>, <code>cuisine</code>, <code>comptoir</code></p>
    </div>
</main>`);
}
