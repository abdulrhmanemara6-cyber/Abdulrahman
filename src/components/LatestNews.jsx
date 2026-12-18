import { useEffect, useState } from "react";
import { fetchCountryNews } from "../services/newsService";

export default function LatestNews({ country }) {
  const [articles, setArticles] = useState([]);
  const [provider, setProvider] = useState("GDELT");
  const [loadedCountryId, setLoadedCountryId] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!country) return;

    const controller = new AbortController();

    fetchCountryNews(country, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setArticles(result.articles);
        setProvider(result.provider || "GDELT");
        setLoadedCountryId(country.id);
        setStatus("success");
      })
      .catch((err) => {
        if (err?.name === "AbortError" || controller.signal.aborted) return;
        setArticles([]);
        setLoadedCountryId(country.id);
        setErrorMessage(
          err?.message || "Could not load recent news right now."
        );
        setStatus("error");
      });

    return () => controller.abort();
  }, [country, reloadKey]);

  function handleRetry() {
    setStatus("loading");
    setErrorMessage("");
    setArticles([]);
    setReloadKey((k) => k + 1);
  }

  const isCurrentCountry = loadedCountryId === country?.id;
  const visibleArticles = isCurrentCountry ? articles : [];

  return (
    <section className="news-section" aria-label="Latest News">
      <div className="news-header">
        <h3>Latest News</h3>
        <span className="news-badge">Past 14 days · {provider}</span>
      </div>

      {status === "loading" && (
        <div className="news-loading" role="status" aria-live="polite">
          <div className="news-skeleton" />
          <div className="news-skeleton" />
          <div className="news-skeleton short" />
          <p className="news-loading-text">
            Loading recent headlines for {country.name}...
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="news-feedback news-error" role="alert">
          <p>{errorMessage}</p>
          <button
            type="button"
            className="news-retry-btn"
            onClick={handleRetry}
          >
            Try again
          </button>
        </div>
      )}

      {status === "success" && visibleArticles.length === 0 && (
        <div className="news-feedback">
          <p>
            No recent English-language news articles were found for{" "}
            <strong>{country.name}</strong> in the past 14 days.
          </p>
        </div>
      )}

      {status === "success" && visibleArticles.length > 0 && (
        <ul className="news-list">
          {visibleArticles.map((article) => (
            <li key={article.id} className="news-item">
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="news-link"
              >
                <span className="news-title">{article.title}</span>
                <span className="news-meta">
                  <span className="news-source">{article.source}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={article.publishedAt.toISOString()}>
                    {article.publishedLabel}
                  </time>
                  <span className="news-external" aria-hidden="true">
                    ↗
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
