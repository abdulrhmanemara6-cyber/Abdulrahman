const GDELT_ENDPOINT = "https://api.gdeltproject.org/api/v2/doc/doc";
const MIN_GDELT_INTERVAL_MS = 5500;
const GDELT_COOLDOWN_MS = 30 * 1000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_ARTICLE_AGE_MS = 14 * 24 * 60 * 60 * 1000;

const newsCache = new Map();
let lastGdeltRequestTime = 0;
let gdeltBlockedUntil = 0;

const QUERY_OVERRIDES = {
  "DR Congo": '"Democratic Republic of the Congo" OR "DR Congo"',
  "Ivory Coast": '"Ivory Coast" OR "Cote d\'Ivoire"',
  Czechia: '"Czechia" OR "Czech Republic"',
  eSwatini: '"Eswatini" OR "Swaziland"',
  "Northern Cyprus": '"Northern Cyprus"',
  "French Southern and Antarctic Lands": '"Antarctica" OR "Southern Ocean"',
};

export function parseNewsDate(rawDate) {
  if (!rawDate || typeof rawDate !== "string") return null;
  const gdeltMatch = rawDate.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/
  );
  if (gdeltMatch) {
    const [, year, month, day, hour, min, sec] = gdeltMatch;
    const date = new Date(`${year}-${month}-${day}T${hour}:${min}:${sec}Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatPublishedDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "Recent";
  }

  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

  if (diffHours < 1) return `${formatted} · Just now`;
  if (diffHours < 24) return `${formatted} · ${diffHours}h ago`;
  if (diffDays === 1) return `${formatted} · Yesterday`;
  if (diffDays <= 14) return `${formatted} · ${diffDays}d ago`;
  return formatted;
}

function buildGdeltQuery(queryTerm) {
  if (QUERY_OVERRIDES[queryTerm]) {
    return `(${QUERY_OVERRIDES[queryTerm]}) sourcelang:eng`;
  }
  const sanitized = queryTerm.replace(/["()]/g, "").trim();
  return `"${sanitized}" sourcelang:eng`;
}

function combineAbortSignals(externalSignal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);

  function onExternalAbort() {
    clearTimeout(timer);
    controller.abort(externalSignal?.reason || new DOMException("Aborted", "AbortError"));
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

function normalizeArticles(rawList) {
  const now = Date.now();
  const seenUrls = new Set();
  const seenTitles = new Set();
  const cleanArticles = [];

  for (const item of rawList) {
    if (!item?.url || !item?.title) continue;

    const publishedAt = parseNewsDate(item.seendate || item.pubDate);
    if (!publishedAt) continue;

    const ageMs = now - publishedAt.getTime();
    if (ageMs < -3600000 || ageMs > MAX_ARTICLE_AGE_MS) continue;

    const title = item.title.trim();
    const normalizedTitle = title.toLowerCase();
    if (seenUrls.has(item.url) || seenTitles.has(normalizedTitle)) continue;

    seenUrls.add(item.url);
    seenTitles.add(normalizedTitle);

    cleanArticles.push({
      id: item.url,
      title,
      source: item.source || item.domain || item.sourcecountry || "News Source",
      url: item.url,
      publishedAt,
      publishedLabel: formatPublishedDate(publishedAt),
    });

    if (cleanArticles.length >= 6) break;
  }

  cleanArticles.sort(
    (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()
  );
  return cleanArticles;
}

async function fetchFromGdelt(queryTerm, externalSignal) {
  const now = Date.now();
  if (now < gdeltBlockedUntil || now - lastGdeltRequestTime < MIN_GDELT_INTERVAL_MS) {
    throw new Error("GDELT rate-limit cooldown active");
  }

  const params = new URLSearchParams({
    query: buildGdeltQuery(queryTerm),
    mode: "ArtList",
    maxrecords: "10",
    format: "json",
    timespan: "14d",
    sort: "DateDesc",
  });

  lastGdeltRequestTime = now;
  const { signal, cleanup } = combineAbortSignals(externalSignal, 6000);

  try {
    const response = await fetch(`${GDELT_ENDPOINT}?${params.toString()}`, {
      signal,
    });
    const rawText = await response.text();

    if (
      response.status === 429 ||
      !response.ok ||
      rawText.toLowerCase().includes("limit requests") ||
      (rawText.trim() && !rawText.trim().startsWith("{"))
    ) {
      gdeltBlockedUntil = Date.now() + GDELT_COOLDOWN_MS;
      throw new Error(`GDELT unavailable (HTTP ${response.status})`);
    }

    if (!rawText.trim()) {
      return { provider: "GDELT", articles: [] };
    }

    const data = JSON.parse(rawText);
    return {
      provider: "GDELT",
      articles: normalizeArticles(data?.articles || []),
    };
  } catch (err) {
    if (!externalSignal?.aborted) {
      gdeltBlockedUntil = Date.now() + GDELT_COOLDOWN_MS;
    }
    throw err;
  } finally {
    cleanup();
  }
}

async function fetchFromLocalFeed(queryTerm, externalSignal) {
  const { signal, cleanup } = combineAbortSignals(externalSignal, 10000);
  try {
    const response = await fetch(
      `/api/news?q=${encodeURIComponent(queryTerm)}`,
      { signal }
    );
    if (!response.ok) {
      throw new Error(`News service returned HTTP ${response.status}`);
    }
    const data = await response.json();
    return {
      provider: data.provider || "Google News",
      articles: normalizeArticles(data?.articles || []),
    };
  } finally {
    cleanup();
  }
}

export async function fetchCountryNews(country, signal) {
  if (!country) return { provider: "GDELT", articles: [] };

  const queryTerm = (country.newsQuery || country.name || "").trim();
  if (!queryTerm) return { provider: "GDELT", articles: [] };

  const cacheKey = `${country.id}::${queryTerm.toLowerCase()}`;
  const cached = newsCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { provider: cached.provider, articles: cached.articles };
  }

  let result;
  try {
    result = await fetchFromGdelt(queryTerm, signal);
  } catch (gdeltErr) {
    if (signal?.aborted) throw gdeltErr;
    result = await fetchFromLocalFeed(queryTerm, signal);
  }

  newsCache.set(cacheKey, {
    fetchedAt: Date.now(),
    provider: result.provider,
    articles: result.articles,
  });

  return result;
}
