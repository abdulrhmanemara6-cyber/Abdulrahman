import { useRef, useState } from "react";
import Header from "./components/Header";
import WorldMap from "./components/WorldMap";
import CountryPanel from "./components/CountryPanel";
import "./App.css";

function getZoomForCountry(country) {
  if (!country) return 1;
  if (!country.area || country.area < 60000) return 3.6;
  if (country.area < 350000) return 2.5;
  if (country.area < 2000000) return 1.85;
  return 1.45;
}

export default function App() {
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [mapFocus, setMapFocus] = useState(null);
  const focusTokenRef = useRef(0);

  function handleSelectCountry(country, options = {}) {
    setSelectedCountry(country);

    if (options.fromSearch && country?.coordinates) {
      focusTokenRef.current += 1;
      setMapFocus({
        center: country.coordinates,
        zoom: getZoomForCountry(country),
        token: focusTokenRef.current,
      });
    }
  }

  return (
    <div className="app-shell">
      <Header onSelectCountry={handleSelectCountry} />

      <main className="main-layout">
        <WorldMap
          selectedCountry={selectedCountry}
          onSelectCountry={handleSelectCountry}
          mapFocus={mapFocus}
        />

        <CountryPanel
          country={selectedCountry}
          onClear={() => setSelectedCountry(null)}
          onSelectCountry={handleSelectCountry}
        />
      </main>
    </div>
  );
}
