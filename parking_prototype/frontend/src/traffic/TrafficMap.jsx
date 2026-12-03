import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const dim = { High: '#ba3e26', Elevated: '#a96225', Lower: '#62594d', Unrated: '#837a70' };
const center = [12.9716, 77.5946];

function Viewport({ spots, selected }) {
  const map = useMap();
  useEffect(() => {
    if (selected?.position) {
      map.setView(selected.position, Math.max(map.getZoom(), 12), { animate: false });
    } else if (spots.length) {
      map.fitBounds(spots.map((spot) => spot.position), { padding: [30, 30], maxZoom: 13 });
    }
  }, [map, spots, selected]);
  return null;
}

export default function TrafficMap({ spots, selected, onSelect }) {
  const [tileError, setTileError] = useState(false);
  const plotted = useMemo(() => spots.filter((spot) => spot.position), [spots]);
  return (
    <div className="map-area">
      <MapContainer className="traffic-map" center={center} zoom={11} scrollWheelZoom={false}>
        <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          eventHandlers={{ tileerror: () => setTileError(true) }} />
        <Viewport spots={plotted} selected={selected} />
        {plotted.map((spot) => {
          const active = selected?.name === spot.name;
          return (
            <CircleMarker key={spot.name} center={spot.position} radius={active ? 11 : 7}
              pathOptions={{ color: active ? '#241b13' : '#fffaf0', weight: active ? 3 : 2, fillColor: dim[spot.severity], fillOpacity: .94 }}
              eventHandlers={{ click: () => onSelect(spot.name) }}>
              <Tooltip direction="top">{spot.name} · {spot.severity}</Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
      {tileError && <p className="map-note" role="status">Some basemap tiles are unavailable. You can still select locations from the list.</p>}
    </div>
  );
}
