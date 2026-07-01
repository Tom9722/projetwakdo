import { esc, squelette } from './_base.js';

export function rendre(pseudo, poste) {
    const lienCuisine  = (poste === 'admin' || poste === 'cuisine')
        ? `<li><a href="/hall/cuisine">Ecran cuisine</a></li>` : '';
    const lienComptoir = (poste === 'admin' || poste === 'comptoir')
        ? `<li><a href="/hall/comptoir">Ecran comptoir</a></li>` : '';

    return squelette('Bord', `
<header class="bandeau">
    <h1>Wakdo - tableau de bord</h1>
    <nav>
        <span>${esc(pseudo)} (${esc(poste)})</span>
        <a href="/hall/sortie">Se deconnecter</a>
    </nav>
</header>
<main class="page">
    <h2>Que veux-tu faire ?</h2>
    <ul class="liens">
        ${lienCuisine}
        ${lienComptoir}
    </ul>
</main>`);
}
