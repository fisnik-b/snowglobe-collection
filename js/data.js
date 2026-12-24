// mySnowglobes — data loading and helpers

const Data = (() => {
  // --- CSV parsing (handles quoted fields, commas and line breaks in quotes) ---
  function parseCSV(text) {
    const rows = [];
    let row = [], field = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    if (!rows.length) return [];
    const headers = rows[0].map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    return rows.slice(1)
      .filter(r => r.some(v => v.trim() !== ''))
      .map(r => Object.fromEntries(headers.map((h, i) => [h, (r[i] || '').trim()])));
  }

  // --- Helpers ---
  const flag = code => {
    const cc = (code || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return '🌍';
    return String.fromCodePoint(...[...cc].map(ch => 0x1F1A5 + ch.charCodeAt(0)));
  };

  const slugify = s => (s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const distanceKm = (lat1, lng1, lat2, lng2) => {
    const r = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * r / 2) ** 2 +
      Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lng2 - lng1) * r / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Accepts 2024-05, 2024-05-12, 05/2024, 12.05.2024, 2024 …
  function parseDate(v) {
    if (!v) return null;
    let m;
    if ((m = v.match(/^(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?$/))) return new Date(+m[1], (+m[2] || 1) - 1, +m[3] || 1);
    if ((m = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) return new Date(+m[3], +m[2] - 1, +m[1]);
    if ((m = v.match(/^(\d{1,2})[-/.](\d{4})$/))) return new Date(+m[2], +m[1] - 1, 1);
    const d = new Date(v);
    return isNaN(d) ? null : d;
  }

  function photoUrl(v) {
    if (!v) return '';
    if (/^https?:\/\//i.test(v) || v.includes('/')) return v;
    return CONFIG.photosFolder + encodeURIComponent(v);
  }

  // Small version used on the shelves (photos/thumbs/, same file name)
  function thumbUrl(v) {
    if (!v || /^https?:\/\//i.test(v) || v.includes('/')) return photoUrl(v);
    return CONFIG.photosFolder + 'thumbs/' + encodeURIComponent(v);
  }

  // --- Normalise rows into snow globe objects ---
  function normalise(rows) {
    const seen = {};
    const globes = [];
    rows.forEach((r, i) => {
      const lat = parseFloat(String(r.latitude).replace(',', '.'));
      const lng = parseFloat(String(r.longitude).replace(',', '.'));
      if (!r.city || isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        console.warn('Skipped row', i + 2, r);
        return;
      }
      let id = slugify(r.city) || 'globe';
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] > 1) id += '-' + seen[id];
      const date = parseDate(r.date_added);
      const files = [r.photo, r.photo_2].filter(Boolean);
      globes.push({
        id,
        index: globes.length,
        // names in both languages; city / country follow the language on screen
        cityEn: r.city,
        cityFr: I18N.cityFr(r.city, r.city_fr),
        countryEn: r.country || '',
        countryFr: I18N.countryFr((r.country_code || '').toUpperCase(), r.country || ''),
        get city() { return I18N.lang === 'fr' ? this.cityFr : this.cityEn; },
        get country() { return I18N.lang === 'fr' ? this.countryFr : this.countryEn; },
        code: (r.country_code || '').toUpperCase(),
        flag: flag(r.country_code),
        continent: r.continent || 'Other',
        color: (CONTINENTS[r.continent] || {}).color || DEFAULT_COLOR,
        lat, lng,
        photo: photoUrl(files[0]),
        photos: files.map(f => ({ src: photoUrl(f), thumb: thumbUrl(f) })),
        date,
        notes: r.notes || '',
        population: parseInt(String(r.population || '').replace(/[^\d]/g, ''), 10) || null,
        distance: distanceKm(CONFIG.home.lat, CONFIG.home.lng, lat, lng),
      });
    });
    // Several snow globes from the same place share one point on the map
    const places = {};
    globes.forEach(g => {
      const key = slugify(g.cityEn) + '|' + g.code;
      (places[key] = places[key] || []).push(g);
    });
    Object.values(places).forEach(list => list.forEach(g => { g.place = list[0].id; g.siblings = list; }));
    return globes;
  }

  async function fetchText() {
    const res = await fetch(CONFIG.sheetUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error('Sheet returned ' + res.status);
    return res.text();
  }
  const parse = (text) => normalise(parseCSV(text));
  async function load() { return parse(await fetchText()); }

  // The last copy of the sheet is kept on the device, so a repeat visit is instant
  const CACHE_KEY = 'mysnowglobes:sheet:v1';
  function readCache() { try { return localStorage.getItem(CACHE_KEY); } catch (_) { return null; } }
  function writeCache(text) { try { localStorage.setItem(CACHE_KEY, text); } catch (_) { /* private mode */ } }

  function stats(globes) {
    const count = (key) => globes.reduce((acc, g) => (acc[g[key]] = (acc[g[key]] || 0) + 1, acc), {});
    const byCountry = count('country');
    const byContinent = count('continent');
    const flags = Object.fromEntries(globes.map(g => [g.country, g.flag]));
    const sortedCountries = Object.entries(byCountry).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const byDistance = [...globes].sort((a, b) => b.distance - a.distance);
    // population records only make sense when every place has a figure
    const byPop = globes.every(g => g.population) ? [...globes] : [];
    byPop.sort((a, b) => b.population - a.population);
    const topCount = sortedCountries.length ? sortedCountries[0][1] : 0;
    const dated = globes.filter(g => g.date);
    const byYear = dated.reduce((acc, g) => (acc[g.date.getFullYear()] = (acc[g.date.getFullYear()] || 0) + 1, acc), {});
    return {
      total: globes.length,
      places: new Set(globes.map(g => g.place)).size,
      multiples: globes.filter(g => g.id === g.place && g.siblings.length > 1),
      countries: sortedCountries.length,
      continents: Object.keys(byContinent).length,
      sortedCountries, flags, byContinent,
      farthest: byDistance[0],
      biggest: byPop[0] || null,
      smallest: byPop.length > 1 ? byPop[byPop.length - 1] : null,
      topCountries: topCount > 1 ? sortedCountries.filter(([, n]) => n === topCount).map(([c]) => c) : [],
      topCount,
      latest: dated.sort((a, b) => b.date - a.date)[0] || null,
      byYear,
    };
  }

  return { load, fetchText, parse, readCache, writeCache, stats, flag, slugify };
})();
