import { esc, squelette } from './_base.js';

export function rendre(pseudo, vagues) {
    const lignes = vagues.map(v => `
<li>
    <strong>Appel ${esc(v.appel)}</strong>
    - ${v.canal === 'sur_place' ? 'sur place' : 'a emporter'}
    - ${Number(v.montant).toFixed(2)} €
    <form method="post" action="/hall/comptoir/quitter" style="display:inline">
        <input type="hidden" name="id" value="${esc(v.id)}">
        <button>Faire quitter</button>
    </form>
</li>`).join('');

    return squelette('Comptoir', `
<header class="bandeau">
    <h1>Comptoir</h1>
    <nav><a href="/hall/bord">retour</a> | <span>${esc(pseudo)}</span></nav>
</header>
<main class="page">
    <p>${vagues.length} vague${vagues.length > 1 ? 's' : ''} criee${vagues.length > 1 ? 's' : ''}</p>
    <ul class="suite-vagues">${lignes || "<li>rien a faire quitter pour l'instant</li>"}</ul>
</main>`);
}
