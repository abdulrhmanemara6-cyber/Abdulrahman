import { useEffect, useRef, useState } from "react";
import { searchCountries } from "../utils/countryUtils";
import CountryFlag from "./CountryFlag";
import worldAtlasLogo from "../assets/world-atlas-logo.svg";

export default function Header({ onSelectCountry }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const results = searchCountries(query, 8);
  const showDropdown = isOpen && query.trim().length > 0;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function handlePick(country) {
    onSelectCountry(country, { fromSearch: true });
    setQuery(country.name);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  }

  function handleKeyDown(event) {
    if (!showDropdown || results.length === 0) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = activeIndex >= 0 ? results[activeIndex] : results[0];
      if (target) handlePick(target);
    } else if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  function handleClear() {
    setQuery("");
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand">
          <img
            src={worldAtlasLogo}
            alt="World Atlas logo"
            className="brand-logo"
            width="40"
            height="40"
          />
          <div className="brand-text">
            <h1>World Atlas</h1>
            <p>Interactive Country Explorer</p>
          </div>
        </div>

        <div className="search-wrapper" ref={containerRef}>
          <div className="search-input-box">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              className="search-input"
              placeholder="Search for a country..."
              aria-label="Search for a country"
              aria-expanded={showDropdown}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
                setActiveIndex(-1);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={handleClear}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {showDropdown && (
            <div className="search-dropdown" role="listbox" aria-label="Country search results">
              {results.length > 0 ? (
                results.map((country, idx) => (
                  <button
                    key={country.id}
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`search-option ${idx === activeIndex ? "is-active" : ""}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handlePick(country)}
                  >
                    <CountryFlag cca2={country.cca2} name={country.name} className="search-flag" />
                    <span className="search-option-text">
                      <span className="search-option-name">{country.name}</span>
                      <span className="search-option-meta">
                        {[country.capital, country.continent].filter(Boolean).join(" · ") ||
                          country.region ||
                          "Territory"}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <div className="search-empty">No matching countries found</div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
