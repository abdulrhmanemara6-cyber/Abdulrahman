import { useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import countriesTopology from "world-atlas/countries-110m.json";
import { getCountryByGeometry, getGeoKey } from "../utils/countryUtils";

const DEFAULT_CENTER = [10, 14];
const DEFAULT_ZOOM = 1;

export default function WorldMap({
  selectedCountry,
  onSelectCountry,
  mapFocus,
}) {
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [userPosition, setUserPosition] = useState({
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
  });
  const [lastFocusToken, setLastFocusToken] = useState(0);
  const wrapperRef = useRef(null);

  // Sync map center/zoom when a country is picked from Search without overriding manual pans.
  if (mapFocus && mapFocus.token !== lastFocusToken) {
    setLastFocusToken(mapFocus.token);
    setUserPosition({
      center: mapFocus.center,
      zoom: mapFocus.zoom,
    });
  }

  function handleZoomIn() {
    setUserPosition((prev) => ({
      ...prev,
      zoom: Math.min(6, Number((prev.zoom * 1.45).toFixed(2))),
    }));
  }

  function handleZoomOut() {
    setUserPosition((prev) => ({
      ...prev,
      zoom: Math.max(1, Number((prev.zoom / 1.45).toFixed(2))),
    }));
  }

  function handleReset() {
    setUserPosition({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
    });
  }

  function handlePointerMove(event, countryName) {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    setHoveredInfo({
      name: countryName,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  return (
    <section className="map-card" aria-label="Interactive world map">
      <div className="map-toolbar">
        <div className="map-toolbar-title">
          <span className="map-status-dot" aria-hidden="true" />
          <span>
            {selectedCountry
              ? `Selected: ${selectedCountry.name}`
              : "Click any country on the map to explore"}
          </span>
        </div>

        <div className="map-zoom-controls" aria-label="Map zoom controls">
          <button
            type="button"
            className="zoom-btn"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            className="zoom-btn"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            className="zoom-btn zoom-reset"
            onClick={handleReset}
            aria-label="Reset map view"
            title="Reset view"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="map-stage" ref={wrapperRef}>
        <ComposableMap
          width={800}
          height={440}
          projection="geoEqualEarth"
          projectionConfig={{ scale: 155 }}
          className="world-map-svg"
        >
          <ZoomableGroup
            center={userPosition.center}
            zoom={userPosition.zoom}
            minZoom={1}
            maxZoom={6}
            translateExtent={[
              [0, 0],
              [800, 440],
            ]}
            onMoveEnd={({ coordinates, zoom }) => {
              if (Array.isArray(coordinates) && coordinates.length === 2) {
                setUserPosition({ center: coordinates, zoom });
              }
            }}
          >
            <Geographies geography={countriesTopology}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const key = getGeoKey(geo);
                  const country = getCountryByGeometry(geo);
                  const isSelected = selectedCountry?.id === key;

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      tabIndex={-1}
                      className={isSelected ? "is-selected" : ""}
                      onClick={() => onSelectCountry(country, { fromSearch: false })}
                      onMouseEnter={(e) => handlePointerMove(e, country.name)}
                      onMouseMove={(e) => handlePointerMove(e, country.name)}
                      onMouseLeave={() => setHoveredInfo(null)}
                      aria-label={country.name}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {hoveredInfo && (
          <div
            className="map-tooltip"
            style={{
              left: `${hoveredInfo.x}px`,
              top: `${hoveredInfo.y}px`,
            }}
            role="status"
          >
            {hoveredInfo.name}
          </div>
        )}
      </div>
    </section>
  );
}
