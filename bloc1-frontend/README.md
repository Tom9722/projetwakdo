# Bloc 1 - Borne client

L'interface de la borne tactile. HTML + CSS + JS vanilla, avec **Tippy.js**
(via CDN) pour les info-bulles. Catalogue dans `data/` (json + images).

## Parcours

1. accueil : sur place ou a emporter
2. ecran principal : rubriques (menus/burgers/sandwichs/wraps/salades/encas/
   frites/boissons/sauces/desserts) + grille de saveurs au centre
3. si "menus" : volet de composition (burger + accompagnement + boisson +
   sauce facultative, option grande taille +0,50 €)
4. sinon : ajout direct au panier
5. panier modifiable (ajustement +/- a tout moment)
6. validation : saisie d'un numero d'appel (1 a 999)
7. ticket : numero, mode, detail, total, attente

## Organisation

```
bloc1-frontend/
├─ index.html      tous les ecrans + meta OG + favicon SVG
├─ css/style.css   le style (palette indigo/abricot/sable, Inter)
├─ js/app.js       toute la logique
└─ data/
   ├─ rubriques.json
   ├─ produits.json
   ├─ insigne.svg     (favicon SVG)
   └─ images/         visuels
```

## Lien avec le bloc 2

A la validation la borne envoie un POST JSON sur `/flux/vague` (l'API
publique du bloc 2). Si l'API n'est pas joignable (test sans bdd) le ticket
s'affiche quand meme.

## Lancer en local (sans bloc 2)

```bash
python -m http.server 8080
```

Puis : http://localhost:8080/
