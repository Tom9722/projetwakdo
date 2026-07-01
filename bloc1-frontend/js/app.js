// Borne Wakdo — Thomas
// Pilote l'écran client : choix du service, navigation dans la carte,
// composition d'un menu, pochette, validation et ticket final.

const ROUTE_CARTE = '/flux/carte';
const ROUTE_VAGUE = '/flux/vague';
const SURTAXE_MAXI = 0.50;

let rubriques = [];
let carte = {};
let rubriqueAffichee = 'menus';
let pochetteContenu = [];
let modeService = '';
let menuEnCompose = null;
let choisis = { accompagnement: null, boisson: null, sauce: null, maxi: false };

document.addEventListener('DOMContentLoaded', () => {
    // On force un état propre à chaque chargement : seul l'écran d'accueil est visible,
    // tous les voiles et la pochette sont fermés. Ça évite qu'un état précédent
    // bloque l'utilisateur avec plusieurs modales superposées.
    document.getElementById('liminaire').hidden = false;
    document.getElementById('frise').hidden = true;
    document.getElementById('bandes').hidden = true;
    document.getElementById('cellier').hidden = true;
    document.getElementById('pochette').hidden = true;
    document.getElementById('voileCompose').hidden = true;
    document.getElementById('voileSaisie').hidden = true;
    document.getElementById('voileTicket').hidden = true;

    chargerRubriques();
    chargerCarte();
    poserValidationLive();
});

function chargerRubriques() {
    fetch('data/rubriques.json')
        .then(reponse => {
            if (!reponse.ok) throw new Error('rubriques indisponibles');
            return reponse.json();
        })
        .then(donnees => { rubriques = donnees; })
        .catch(() => { rubriques = []; });
}

function chargerCarte() {
    fetch('data/produits.json')
        .then(reponse => {
            if (!reponse.ok) throw new Error('carte indisponible');
            return reponse.json();
        })
        .then(donnees => { carte = donnees; })
        .catch(() => { carte = {}; });
}

window.amorcer = function (mode) {
    modeService = mode;
    document.getElementById('liminaire').hidden = true;
    document.getElementById('frise').hidden = false;
    document.getElementById('friseMode').textContent = (mode === 'sur_place' ? 'Sur place' : 'À emporter');
    document.getElementById('bandes').hidden = false;
    document.getElementById('cellier').hidden = false;
    dessinerBandes();
    afficherBande(rubriqueAffichee);
    poserInfobulles();
};

function dessinerBandes() {
    const nav = document.getElementById('bandes');
    nav.innerHTML = '';
    rubriques.forEach(r => {
        const b = document.createElement('button');
        b.textContent = r.titre;
        if (r.titre === rubriqueAffichee) b.classList.add('bande-active');
        b.addEventListener('click', () => afficherBande(r.titre));
        nav.appendChild(b);
    });
}

function afficherBande(titre) {
    rubriqueAffichee = titre;
    document.querySelectorAll('#bandes button').forEach(b => {
        b.classList.toggle('bande-active', b.textContent === titre);
    });
    document.getElementById('cellierTitre').textContent = titre;
    const ronde = document.getElementById('ronde');
    ronde.innerHTML = '';
    (carte[titre] || []).forEach(produit => {
        const fiche = document.createElement('article');
        fiche.className = 'fiche-article';
        // Si le visuel n'existe pas sur le serveur, on remplace la balise
        // par un petit emblème à la place pour ne pas afficher une icône cassée.
        const visuel = produit.visuel
            ? `<img src="data/images${secur(produit.visuel)}" alt="" loading="lazy" onerror="this.parentNode.replaceChild(Object.assign(document.createElement('div'), {className:'fiche-empreinte', textContent:'🍔'}), this)">`
            : '';
        fiche.innerHTML = `
            ${visuel}
            <p class="fiche-nom" data-tippy-content="${secur(produit.detail || produit.nom)}">${secur(produit.nom)}</p>
            <p class="fiche-tarif">${produit.prix.toFixed(2)} €</p>
        `;
        const bouton = document.createElement('button');
        if (produit.type === 'menu') {
            bouton.textContent = 'Composer';
            bouton.addEventListener('click', () => ouvrirCompose(produit));
        } else {
            bouton.textContent = 'Ajouter';
            bouton.addEventListener('click', () => ajouterDirect(produit));
        }
        fiche.appendChild(bouton);
        ronde.appendChild(fiche);
    });
    poserInfobulles();
}

// Branche Tippy.js sur les noms d'articles, avec un repli silencieux
// si la lib n'est pas chargée (par exemple si le CDN est bloqué).
function poserInfobulles() {
    if (typeof tippy !== 'function') return;
    tippy('[data-tippy-content]', { animation: 'fade', theme: 'light', delay: [150, 0] });
}

function ouvrirCompose(menu) {
    menuEnCompose = menu;
    choisis = { accompagnement: null, boisson: null, sauce: null, maxi: false };
    document.getElementById('composeTitre').textContent = menu.nom;
    const corps = document.getElementById('composeCorps');
    corps.innerHTML = '';
    blocChoix(corps, 'Accompagnement', carte['accompagnements'] || carte['frites'] || [], 'accompagnement');
    blocChoix(corps, 'Boisson', carte['boissons'] || [], 'boisson');
    blocChoix(corps, 'Sauce', carte['sauces'] || [], 'sauce');

    const maxiBloc = document.createElement('div');
    maxiBloc.className = 'compose-bloc';
    maxiBloc.innerHTML = `
        <h3>Format maxi (+${SURTAXE_MAXI.toFixed(2)} €)</h3>
        <label>
            <input type="checkbox" id="composeMaxi"> Passer en format maxi
        </label>
    `;
    corps.appendChild(maxiBloc);
    document.getElementById('composeMaxi').addEventListener('change', evenement => {
        choisis.maxi = evenement.target.checked;
    });

    document.getElementById('voileCompose').hidden = false;
}

function blocChoix(parent, titre, liste, cle) {
    const bloc = document.createElement('div');
    bloc.className = 'compose-bloc';
    bloc.innerHTML = `<h3>${secur(titre)}</h3>`;
    const grille = document.createElement('div');
    grille.className = 'compose-grille';
    liste.forEach(produit => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = produit.nom;
        b.addEventListener('click', () => {
            choisis[cle] = produit;
            grille.querySelectorAll('button').forEach(autre => autre.classList.remove('compose-actif'));
            b.classList.add('compose-actif');
        });
        grille.appendChild(b);
    });
    bloc.appendChild(grille);
    parent.appendChild(bloc);
}

window.fermerCompose = function () { document.getElementById('voileCompose').hidden = true; };

window.validerCompose = function () {
    if (!menuEnCompose) return;
    if (!choisis.accompagnement || !choisis.boisson) {
        // Accompagnement et boisson sont obligatoires pour un menu,
        // la sauce reste optionnelle.
        return;
    }
    const morceaux = [
        choisis.accompagnement.nom,
        choisis.boisson.nom
    ];
    if (choisis.sauce) morceaux.push(choisis.sauce.nom);
    if (choisis.maxi) morceaux.push('format maxi');
    const detail = `${menuEnCompose.nom} (${morceaux.join(', ')})`;
    const tarif = menuEnCompose.prix + (choisis.maxi ? SURTAXE_MAXI : 0);
    pochetteContenu.push({ libelle: detail, prix: tarif, quantite: 1 });
    rafraichirPochette();
    fermerCompose();
};

function ajouterDirect(produit) {
    pochetteContenu.push({ libelle: produit.nom, prix: produit.prix, quantite: 1 });
    rafraichirPochette();
}

window.ouvrirPochette = function () {
    document.getElementById('pochette').hidden = false;
};
window.fermerPochette = function () {
    document.getElementById('pochette').hidden = true;
};

function rafraichirPochette() {
    // Le compteur en haut affiche la somme des quantités, pas juste le nombre de lignes.
    const compte = pochetteContenu.reduce((s, l) => s + l.quantite, 0);
    document.getElementById('vignette').textContent = compte;

    const ul = document.getElementById('pochetteListe');
    ul.innerHTML = '';
    pochetteContenu.forEach((ligne, i) => {
        const li = document.createElement('li');
        li.className = 'pochette-ligne';
        li.innerHTML = `
            <span class="pochette-libelle">${secur(ligne.libelle)}</span>
            <span class="pochette-controles">
                <button class="pochette-qte" onclick="ajusterQuantite(${i}, -1)" aria-label="Retirer un exemplaire">−</button>
                <span class="pochette-nombre" aria-label="quantité">${ligne.quantite}</span>
                <button class="pochette-qte" onclick="ajusterQuantite(${i}, 1)" aria-label="Ajouter un exemplaire">+</button>
                <span class="pochette-prix">${(ligne.prix * ligne.quantite).toFixed(2)} €</span>
                <button class="pochette-otal" onclick="retirerPochette(${i})" aria-label="Retirer la ligne">×</button>
            </span>
        `;
        ul.appendChild(li);
    });
    document.getElementById('pochetteTotal').textContent = totalPochette().toFixed(2);
}

window.ajusterQuantite = function (i, delta) {
    if (!pochetteContenu[i]) return;
    pochetteContenu[i].quantite += delta;
    if (pochetteContenu[i].quantite <= 0) {
        pochetteContenu.splice(i, 1);
    }
    rafraichirPochette();
};

window.retirerPochette = function (i) {
    pochetteContenu.splice(i, 1);
    rafraichirPochette();
};

function totalPochette() {
    return pochetteContenu.reduce((somme, ligne) => somme + ligne.prix * ligne.quantite, 0);
}

window.ouvrirSaisie = function () {
    if (pochetteContenu.length === 0) {
        // Pochette vide : on ne va pas plus loin.
        return;
    }
    // On referme les autres voiles pour éviter qu'ils se superposent.
    document.getElementById('voileCompose').hidden = true;
    document.getElementById('voileTicket').hidden = true;
    document.getElementById('pochette').hidden = true;
    document.getElementById('voileSaisie').hidden = false;
};
window.fermerSaisie = function () { document.getElementById('voileSaisie').hidden = true; };

// Validation en direct sur le champ de retrait.
function poserValidationLive() {
    const champ = document.getElementById('champRetrait');
    const signal = document.getElementById('signalRetrait');
    if (!champ || !signal) return;

    const inspecter = () => {
        if (champ.value === '') {
            signal.hidden = true;
            champ.classList.remove('saisie-fausse');
            return true;
        }
        const v = parseInt(champ.value, 10);
        const ok = Number.isInteger(v) && v >= 1 && v <= 999;
        if (!ok) {
            signal.hidden = false;
            signal.textContent = 'Indiquez un numéro entre 1 et 999.';
            champ.classList.add('saisie-fausse');
        } else {
            signal.hidden = true;
            champ.classList.remove('saisie-fausse');
        }
        return ok;
    };

    champ.addEventListener('input', inspecter);
    champ.addEventListener('blur', inspecter);
}

window.transmettre = function () {
    const champ = document.getElementById('champRetrait');
    const numero = parseInt(champ.value, 10);
    if (!Number.isInteger(numero) || numero < 1 || numero > 999) {
        document.getElementById('signalRetrait').hidden = false;
        champ.focus();
        return;
    }
    document.getElementById('signalRetrait').hidden = true;

    const total = totalPochette();
    const charge = {
        appel: numero,
        canal: modeService === 'emporter' ? 'emporter' : 'sur_place',
        montant: total,
        lignes: pochetteContenu.map(l => ({ nom: l.libelle, cout: l.prix, quantite: l.quantite }))
    };

    fetch(ROUTE_VAGUE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(charge)
    })
        .then(reponse => {
            if (!reponse.ok) throw new Error('refus serveur ' + reponse.status);
            return reponse.json();
        })
        .then(() => afficherTicket(numero, total))
        .catch(() => {
            // Si le serveur ne répond pas, on garde le ticket local pour ne pas perdre le client :
            // un croupier en cuisine verra le souci côté monitoring.
            afficherTicket(numero, total);
        });
};

function afficherTicket(numero, total) {
    // On referme proprement tout ce qui pourrait traîner
    // avant d'afficher le ticket final.
    document.getElementById('voileSaisie').hidden = true;
    document.getElementById('voileCompose').hidden = true;
    document.getElementById('pochette').hidden = true;
    document.getElementById('ticketNumero').textContent = numero;
    document.getElementById('ticketMode').textContent = modeService === 'sur_place' ? '🍽️ Sur place' : '🥡 À emporter';

    const ul = document.getElementById('ticketDetail');
    ul.innerHTML = '';
    pochetteContenu.forEach(ligne => {
        const li = document.createElement('li');
        li.textContent = `${ligne.libelle} × ${ligne.quantite}`;
        ul.appendChild(li);
    });
    document.getElementById('ticketTotal').textContent = `Total : ${total.toFixed(2)} €`;
    document.getElementById('ticketAttente').textContent = 'Temps d\'attente estimé : ' + estimerAttente() + ' min';
    document.getElementById('voileTicket').hidden = false;
}

function estimerAttente() {
    const base = 4;
    return base + Math.min(14, pochetteContenu.length * 2);
}

window.repartir = function () {
    pochetteContenu = [];
    modeService = '';
    menuEnCompose = null;
    choisis = { accompagnement: null, boisson: null, sauce: null, maxi: false };
    // On referme TOUS les voiles pour repartir d'un écran propre.
    document.getElementById('voileTicket').hidden = true;
    document.getElementById('voileSaisie').hidden = true;
    document.getElementById('voileCompose').hidden = true;
    document.getElementById('pochette').hidden = true;
    document.getElementById('cellier').hidden = true;
    document.getElementById('frise').hidden = true;
    document.getElementById('bandes').hidden = true;
    document.getElementById('pochetteListe').innerHTML = '';
    document.getElementById('vignette').textContent = '0';
    document.getElementById('pochetteTotal').textContent = '0.00';
    document.getElementById('liminaire').hidden = false;
};

function secur(texte) {
    return String(texte == null ? '' : texte)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
