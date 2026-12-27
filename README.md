# mySnowglobes

Ma collection de boules à neige sur un globe 3D interactif.
**Site :** https://fisnik-b.github.io/snowglobe-collection/

## Ajouter une boule à neige

1. **Google Sheets** « Snowglobe Collection » : ajouter une ligne.
   Deux boules de la même ville = deux lignes, avec exactement la même ville et les mêmes coordonnées.
2. **Photos** (facultatif, 1 ou 2 par boule) : déposer les fichiers dans le dossier [`photos/`](photos/) sur GitHub
   (format portrait 3:4, 1500 × 2000 px, < 700 Ko, en JPG) — *Add file → Upload files* —
   puis écrire leurs noms dans les colonnes `photo` et `photo_2`.
3. C'est tout : le site relit le Sheets à chaque ouverture (Google met parfois quelques minutes à rafraîchir).

### Colonnes du Sheets

| Colonne | Obligatoire | Exemple | Rôle |
|---|---|---|---|
| `city` | oui | `Colombo` | Nom affiché |
| `country` | oui | `Sri Lanka` | Pays affiché |
| `country_code` | oui | `LK` | Code ISO à 2 lettres → drapeau automatique |
| `continent` | oui | `Asia` | Europe, Asia, Africa, North America, South America, Oceania |
| `latitude` / `longitude` | oui | `7.29` / `80.63` | Position sur le globe |
| `photo` | non | `colombo_1.jpg` | Photo principale, dans `photos/` |
| `photo_2` | non | `colombo_2.jpg` | Deuxième photo |
| `date_added` | non | `2025-11` | Mois d'ajout → tri « Newest » et stats par année |
| `city_fr` | non | `Séville` | Nom français, si le site ne le traduit pas déjà (liste dans `js/i18n.js`) |
| `notes` | non | `Offerte par…` | Petit texte affiché sur la fiche |

Les colonnes facultatives peuvent être ajoutées à droite à tout moment ; le site les détecte par leur nom.

## Fonctionnalités

- Globe 3D qui tourne au démarrage, zoom fluide jusqu'à la ville
- Recherche (ville, pays, continent) et filtres par continent
- Vitrine : les boules posées sur des étagères, 4 par planche, un rayon par continent, rangées par pays
- Statistiques : continents, records, pays, ajouts par année
- Plusieurs boules d'un même lieu : un seul point sur le globe (×2), chaque boule sur l'étagère et dans la fiche
- **Surprends-moi** : ouvre une boule au hasard, sans répétition, dans le continent filtré ; le bouton est aussi dans la fiche sur téléphone, pour enchaîner ; aussi en secouant le téléphone
  (sur iPhone, toucher d'abord le bouton une fois par visite pour autoriser le mouvement)
- Site en français par défaut, bouton **EN / FR** en haut (choix mémorisé) ; noms du globe dans la même langue, jamais dans un autre alphabet
- La recherche accepte le français et l'anglais dans les deux langues
- Fiche par boule façon « socle souvenir » : photo, nom gravé en doré, neige, boule suivante/précédente
  (boutons, flèches ou balayage)
- Lien direct vers une boule : `…/snowglobe-collection/#colombo` (bouton **Share**)
- Icône pour « Ajouter à l'écran d'accueil » sur iPhone
- Compteur de visites GoatCounter (sans cookies), au total et par snowglobe (`globe/…`), visible sur https://fisnik.goatcounter.com ;
  les liens d'essai sont comptés à part (`essai/globe/…`)

## Structure

```
index.html            page
css/app.css           styles (thème sombre)
js/config.js          réglages : lien du Sheets, couleurs, point de référence
js/i18n.js            textes français / anglais, noms de villes
js/data.js            lecture du Sheets, drapeaux, statistiques
js/globe.js           globe 3D (MapLibre + OpenFreeMap)
js/shake.js           détection du téléphone secoué
js/ui.js              interface : filtres, recherche, panneau, fiche
js/app.js             assemblage
photos/               photos des boules à neige (photos/thumbs/ : miniatures de la vitrine)
assets/               icônes de l'app
```

## Technique

- [MapLibre GL JS](https://maplibre.org/) 5 (projection globe) via CDN, aucune étape de build
- Fond de carte [OpenFreeMap](https://openfreemap.org/) (gratuit, sans clé), recoloré en sombre
- Pays de la collection teintés sur le globe : frontières [Natural Earth](https://www.naturalearthdata.com/) 1:50m (domaine public), simplifiées dans `assets/countries.geojson` ; la teinte s'efface en zoomant pour laisser place aux frontières précises du fond de carte
- Hébergement GitHub Pages (branche `main`, dossier racine)
- Tester en local : `python3 -m http.server` puis http://localhost:8000 (pas en double-cliquant sur le fichier)

> **Après une modification du CSS ou du JS**, changer le numéro `?v=…` dans `index.html`
> (ex. la date du jour) pour que les téléphones rechargent les nouveaux fichiers.
