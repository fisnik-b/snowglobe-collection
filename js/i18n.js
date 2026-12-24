// mySnowglobes — languages. French by default, English with the FR/EN button.
// Country names are translated by the browser from country_code.
// City names: list below; a "city_fr" column in the sheet wins over it.

const I18N = (() => {
  const KEY = 'mysnowglobes:lang';
  let lang = 'fr';
  try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (_) { /* private mode */ }

  const TEXT = {
    fr: {
      switchLabel: 'EN', switchTitle: 'Switch to English',
      mapLabel: 'Globe interactif de la collection de boules à neige',
      loading: 'On secoue les boules à neige…',
      wholeGlobe: 'Revenir au globe entier',
      search: 'Chercher une ville ou un pays', clearSearch: 'Effacer la recherche',
      filter: 'Filtrer par continent', all: 'Toutes',
      surprise: 'Surprends-moi', surpriseLabel: 'Surprends-moi : ouvrir une boule au hasard',
      shakeFirst: 'Touche, puis secoue ton téléphone', shake: 'ou secoue ton téléphone',
      shakeNow: 'Secoue ton téléphone pour en voir une autre',
      drawer: 'Agrandir ou réduire le panneau', collection: 'Collection', stats: 'Statistiques',
      since: (y) => `Collection commencée en ${y}`,
      summary: (g, p, c) => `${g} boules, ${p} lieux, ${c} pays`,
      empty: 'Pas encore de boule à neige ici.',
      noMatch: 'Aucun résultat. Le prochain voyage, peut-être ?',
      kpiGlobes: 'boules à neige', kpiPlaces: 'lieux', kpiCountries: 'pays',
      byContinent: 'Par continent', byContinentLabel: 'Répartition des boules à neige par continent',
      records: 'Records', most: 'Le plus de boules', nEach: (n) => `${n} chacun`, nGlobes: (n) => `${n} boules à neige`,
      latest: 'Dernière arrivée', biggest: 'Plus grande ville', smallest: 'Plus petite ville',
      farthest: (h) => `La plus éloignée de ${h}`,
      multiples: 'Plusieurs boules du même lieu', perYear: 'Ajouts par année', countries: 'Pays',
      singles: (n) => `+ ${n} pays avec une seule boule`,
      millions: (n, s) => `${s} million${n >= 2 ? 's' : ''} d’habitants`, people: (s) => `${s} habitants`,
      from: (km, h) => `${km} km de ${h}`, added: (d) => `Ajoutée en ${d}`,
      siblings: 'Boules à neige du même lieu', sibling: (c, i, n) => `${c}, boule ${i} sur ${n}`,
      photoAlt: (c, i, n) => `Boule à neige, ${c}` + (n > 1 ? `, photo ${i} sur ${n}` : ''),
      photoN: (i, n) => `Photo ${i} sur ${n}`, zoom: 'Agrandir la photo', soon: 'Photo à venir',
      close: 'Fermer', prev: 'Boule précédente', next: 'Boule suivante', share: 'Partager',
      photo: 'Photo', closePhoto: 'Fermer la photo', zoomHint: 'Pince ou touche deux fois pour zoomer',
      copied: 'Lien copié', shareFail: 'Impossible de partager ce lien',
      loadFail: 'La collection n’a pas pu être chargée. Vérifie ta connexion et recharge la page.',
    },
    en: {
      switchLabel: 'FR', switchTitle: 'Passer en français',
      mapLabel: 'Interactive globe of the snow globe collection',
      loading: 'Shaking the snow globes…',
      wholeGlobe: 'Back to the whole globe',
      search: 'Search a city or country', clearSearch: 'Clear search',
      filter: 'Filter by continent', all: 'All',
      surprise: 'Surprise me', surpriseLabel: 'Surprise me: open a random snow globe',
      shakeFirst: 'Tap once, then shake your phone', shake: 'or shake your phone',
      shakeNow: 'Now shake your phone for another one',
      drawer: 'Expand or collapse the panel', collection: 'Collection', stats: 'Stats',
      since: (y) => `Collected since ${y}`,
      summary: (g, p, c) => `${g} globes, ${p} places, ${c} countries`,
      empty: 'No snow globe here yet.',
      noMatch: 'No match — maybe the next trip?',
      kpiGlobes: 'snow globes', kpiPlaces: 'places', kpiCountries: 'countries',
      byContinent: 'By continent', byContinentLabel: 'Share of snow globes by continent',
      records: 'Records', most: 'Most snow globes', nEach: (n) => `${n} each`, nGlobes: (n) => `${n} snow globes`,
      latest: 'Latest arrival', biggest: 'Biggest city', smallest: 'Smallest city',
      farthest: (h) => `Farthest from ${h}`,
      multiples: 'More than one from the same place', perYear: 'Added per year', countries: 'Countries',
      singles: (n) => `+ ${n} ${n === 1 ? 'country' : 'countries'} with one snow globe`,
      millions: (n, s) => `${s} million people`, people: (s) => `${s} people`,
      from: (km, h) => `${km} km from ${h}`, added: (d) => `Added in ${d}`,
      siblings: 'Snow globes from the same place', sibling: (c, i, n) => `${c}, snow globe ${i} of ${n}`,
      photoAlt: (c, i, n) => `Snow globe from ${c}` + (n > 1 ? `, photo ${i} of ${n}` : ''),
      photoN: (i, n) => `Photo ${i} of ${n}`, zoom: 'Zoom into the photo', soon: 'Photo coming soon',
      close: 'Close', prev: 'Previous snow globe', next: 'Next snow globe', share: 'Share',
      photo: 'Photo', closePhoto: 'Close photo', zoomHint: 'Pinch or double-tap to zoom',
      copied: 'Link copied', shareFail: 'Could not share this link',
      loadFail: 'The collection could not be loaded. Check your connection and refresh.',
    },
  };

  const CONTINENT_FR = {
    'Europe': ['Europe'], 'Asia': ['Asie'], 'Africa': ['Afrique'], 'Oceania': ['Océanie'],
    'North America': ['Amérique du Nord', 'Amér. du Nord'], 'South America': ['Amérique du Sud', 'Amér. du Sud'],
  };

  // Only the cities whose French name differs (some are there for future snow globes)
  const CITY_FR = {
    'A Coruña': 'La Corogne', 'Abu Dhabi': 'Abou Dabi', 'Algiers': 'Alger', 'Antwerp': 'Anvers', 'Athens': 'Athènes',
    'Barcelona': 'Barcelone', 'Basel': 'Bâle', 'Beijing': 'Pékin', 'Bern': 'Berne', 'Brussels': 'Bruxelles',
    'Bucharest': 'Bucarest', 'Cádiz': 'Cadix', 'Cairo': 'Le Caire', 'Copenhagen': 'Copenhague', 'Corfu': 'Corfou',
    'Crete': 'Crète', 'Dubai': 'Dubaï', 'Edinburgh': 'Édimbourg', 'Frankfurt': 'Francfort',
    'Geneva': 'Genève', 'Genoa': 'Gênes', 'Ghent': 'Gand', 'Hamburg': 'Hambourg',
    'Havana': 'La Havane', 'Jerusalem': 'Jérusalem', 'Krakow': 'Cracovie', 'Lisbon': 'Lisbonne', 'London': 'Londres',
    'Málaga': 'Malaga', 'Mallorca': 'Majorque', 'Marrakesh': 'Marrakech', 'Menorca': 'Minorque', 'Mexico City': 'Mexico',
    'Moscow': 'Moscou', 'Muscat': 'Mascate', 'Nicosia': 'Nicosie', 'Nuremberg': 'Nuremberg', 'Olympia': 'Olympie',
    'Palermo': 'Palerme', 'Pisa': 'Pise', 'Reykjavik': 'Reykjavik', 'Salzburg': 'Salzbourg', 'San Marino': 'Saint-Marin',
    'Santo Domingo': 'Saint-Domingue', 'Sardinia': 'Sardaigne', 'Seoul': 'Séoul', 'Seville': 'Séville',
    'Sicily': 'Sicile', 'Singapore': 'Singapour', 'Tangier': 'Tanger', 'Valencia': 'Valence', 'Venice': 'Venise',
    'Verona': 'Vérone', 'Vienna': 'Vienne', 'Warsaw': 'Varsovie',
  };

  // Other names people may type in the search
  const ALIASES = {
    GB: 'angleterre ecosse grande bretagne england scotland uk', US: 'usa etats unis amerique', NL: 'hollande holland',
    CZ: 'republique tcheque czechia', AE: 'emirats uae', MK: 'macedoine macedonia', KR: 'coree korea',
    CV: 'cabo verde', TR: 'turkiye',
  };

  let regionFr = null;
  try { regionFr = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (_) { /* old browser: names stay in English */ }
  function countryFr(code, name) {
    if (!regionFr || !/^[A-Z]{2}$/.test(code || '')) return name;
    try { const n = regionFr.of(code); return n && n !== code ? n : name; } catch (_) { return name; }
  }

  const t = (key, ...args) => {
    const v = TEXT[lang][key];
    return typeof v === 'function' ? v(...args) : v;
  };
  const continentIn = (l, c, short) => {
    if (l === 'en') return short ? (CONTINENTS[c] || {}).short || c : c;
    const n = CONTINENT_FR[c];
    return n ? (short && n[1]) || n[0] : c;
  };

  // Texts written in index.html: data-t (text), data-t-label (aria-label), data-t-title, data-t-ph (placeholder)
  function applyStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(e => (e.textContent = t(e.dataset.t)));
    document.querySelectorAll('[data-t-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.tLabel)));
    document.querySelectorAll('[data-t-title]').forEach(e => (e.title = t(e.dataset.tTitle)));
    document.querySelectorAll('[data-t-ph]').forEach(e => (e.placeholder = t(e.dataset.tPh)));
  }

  function set(l) {
    lang = l === 'en' ? 'en' : 'fr';
    try { localStorage.setItem(KEY, lang); } catch (_) { /* private mode */ }
    applyStatic();
  }

  return {
    t, set, applyStatic, countryFr, continentIn,
    get lang() { return lang; },
    get locale() { return lang === 'fr' ? 'fr-CH' : 'en-GB'; },
    cityFr: (name, own) => own || CITY_FR[name] || name,
    city: (name) => (lang === 'fr' ? CITY_FR[name] || name : name),
    continent: (c, short) => continentIn(lang, c, short),
    aliases: (code) => ALIASES[code] || '',
  };
})();
