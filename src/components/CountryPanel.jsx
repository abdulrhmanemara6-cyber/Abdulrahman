import { formatArea, formatPopulation, getCountryById } from "../utils/countryUtils";
import CountryFlag from "./CountryFlag";
import LatestNews from "./LatestNews";

const QUICK_PICKS = ["818", "392", "076", "250", "275"];

function InfoItem({ label, value, note }) {
  return (
    <div className="info-item">
      <dt className="info-label">{label}</dt>
      <dd className="info-value">
        <span>{value || "Unavailable"}</span>
        {note && <span className="info-note">{note}</span>}
      </dd>
    </div>
  );
}

export default function CountryPanel({
  country,
  onClear,
  onSelectCountry,
}) {
  if (!country) {
    return (
      <aside className="country-panel empty-panel" aria-label="Country information">
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
          </div>
          <h2>Explore a Country</h2>
          <p>
            Click any country on the map or use the search bar above to view
            detailed facts and the latest news.
          </p>

          <div className="quick-picks">
            <span className="quick-picks-label">Quick examples:</span>
            <div className="quick-picks-list">
              {QUICK_PICKS.map((id) => {
                const item = getCountryById(id);
                if (!item) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    className="quick-pick-btn"
                    onClick={() => onSelectCountry(item, { fromSearch: true })}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const formattedPopulation = formatPopulation(country.population);
  const populationNote = formattedPopulation
    ? [country.populationYear, country.populationSource].filter(Boolean).join(" · ")
    : country.populationNote || null;

  const currenciesText =
    country.currencies && country.currencies.length > 0
      ? country.currencies
          .map((c) => `${c.name} (${c.code})`)
          .join(", ")
      : null;

  const languagesText =
    country.languages && country.languages.length > 0
      ? country.languages.join(", ")
      : null;

  const formattedArea = formatArea(country.area);

  return (
    <aside className="country-panel" aria-label={`Information for ${country.name}`}>
      <div className="country-header">
        <div className="country-identity">
          <CountryFlag cca2={country.cca2} name={country.name} className="country-flag" />
          <div>
            <div className="country-title-row">
              <h2>{country.name}</h2>
              {country.disputed && (
                <span className="disputed-badge" title="Disputed or special status territory">
                  Special / Disputed Status
                </span>
              )}
            </div>
            {country.officialName && country.officialName !== country.name && (
              <p className="country-official-name">{country.officialName}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          className="panel-close-btn"
          onClick={onClear}
          aria-label="Clear selected country"
          title="Clear selection"
        >
          ×
        </button>
      </div>

      <dl className="info-grid">
        <InfoItem
          label="Capital City"
          value={country.capital}
          note={country.capitalNote}
        />
        <InfoItem
          label="Population"
          value={formattedPopulation}
          note={populationNote}
        />
        <InfoItem
          label="Currency"
          value={currenciesText}
          note={country.currencyNote}
        />
        <InfoItem
          label="Official Languages"
          value={languagesText}
          note={country.languageNote}
        />
        <InfoItem label="Continent" value={country.continent} />
        <InfoItem label="Region" value={country.region} />
        <InfoItem
          label="Area"
          value={formattedArea}
          note={country.areaNote}
        />
      </dl>

      <LatestNews key={country.id} country={country} />
    </aside>
  );
}
