import countriesData from "../data/countries.json";

export function getGeoKey(geo) {
  if (!geo) return "";
  return geo.id ? String(geo.id) : geo.properties?.name || "";
}

export function getCountryById(id) {
  if (!id) return null;
  return countriesData[String(id)] || null;
}

export function getCountryByGeometry(geo) {
  const key = getGeoKey(geo);
  if (key && countriesData[key]) {
    return countriesData[key];
  }

  const rawName = geo?.properties?.name || "Unknown Territory";
  return {
    id: key || rawName,
    mapName: rawName,
    name: rawName === "Israel" ? "Occupied Palestine" : rawName,
    officialName: rawName === "Israel" ? "Occupied Palestine" : rawName,
    cca2: null,
    cca3: null,
    capital: null,
    population: null,
    populationYear: null,
    populationSource: null,
    currencies: [],
    languages: [],
    continent: null,
    region: null,
    area: null,
    coordinates: [0, 0],
    newsQuery: rawName === "Israel" ? "Palestine" : rawName,
  };
}

export const ALL_COUNTRIES = Object.values(countriesData).sort((a, b) =>
  a.name.localeCompare(b.name, "en")
);

export function searchCountries(query, limit = 8) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const scored = [];
  for (const country of ALL_COUNTRIES) {
    const name = country.name.toLowerCase();
    const official = (country.officialName || "").toLowerCase();
    const mapName = (country.mapName || "").toLowerCase();
    const capital = (country.capital || "").toLowerCase();
    const cca2 = (country.cca2 || "").toLowerCase();
    const cca3 = (country.cca3 || "").toLowerCase();

    let score = 0;
    if (name === normalized || cca2 === normalized || cca3 === normalized) {
      score = 100;
    } else if (name.startsWith(normalized)) {
      score = 80;
    } else if (name.split(/[\s-]+/).some((part) => part.startsWith(normalized))) {
      score = 65;
    } else if (name.includes(normalized)) {
      score = 50;
    } else if (official.includes(normalized) || mapName.includes(normalized)) {
      score = 35;
    } else if (capital.includes(normalized)) {
      score = 20;
    }

    if (score > 0) {
      scored.push({ country, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.country.name.localeCompare(b.country.name, "en");
  });

  return scored.slice(0, limit).map((item) => item.country);
}

export function formatPopulation(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return null;
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatArea(value) {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) return null;
  return `${new Intl.NumberFormat("en-US").format(value)} km²`;
}
