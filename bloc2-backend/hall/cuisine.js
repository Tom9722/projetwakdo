import { esc, squelette } from './_base.js';

export function rendre(pseudo, vagues) {
    const lignes = vagues.map(v => {
        const detail = (v.detail || []).map(l =>
            `<li>${esc(l.nom)} x${esc(l.quantite)} - ${Number(l.cout).toFixed(2)} €</li>`
        ).join('');
        const action = v.etat === 'captee'
            ? `<button name="vers" value="chauffe">Lancer chauffe</button>`
            : `<button name="vers" value="criee">Crier</button>`;
        return `
<tr>
    <td>#${esc(v.id)}</td>
    <td>${esc(v.appel)}</td>
    <td>${esc(v.etat)}</td>
    <td><ul class="sous-lignes">${detail}</ul></td>
    <td>
        <form method="post" action="/hall/cuisine/pousser">
            <input type="hidden" name="id" value="${esc(v.id)}">
            ${action}
        </form>
    </td>
</tr>`;
    }).join('');

    return squelette('Cuisine', `
<header class="bandeau">
    <h1>Cuisine</h1>
    <nav><a href="/hall/bord">retour</a> | <span>${esc(pseudo)}</span></nav>
</header>
<main class="page">
    <p>${vagues.length} vague${vagues.length > 1 ? 's' : ''} en cours</p>
    <table class="grille">
        <thead><tr><th>#</th><th>Appel</th><th>Etat</th><th>Detail</th><th></th></tr></thead>
        <tbody>${lignes || '<tr><td colspan="5">aucune vague</td></tr>'}</tbody>
    </table>
</main>`);
}
