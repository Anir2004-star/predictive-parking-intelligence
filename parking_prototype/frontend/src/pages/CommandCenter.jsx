import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { trafficLink } from '../traffic/api';
import { useStation, useTraffic } from '../traffic/useTraffic';
import { formatValue, Severity, Stat, Workspace } from '../traffic/Workspace';
import TrafficMap from '../traffic/TrafficMap';

export default function CommandCenter() {
  const { spots, loading } = useTraffic();
  const { name, selected, select } = useStation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const shown = useMemo(() => spots.filter((spot) =>
    (!filter || spot.severity === filter) && spot.name.toLowerCase().includes(search.trim().toLowerCase())),
  [spots, search, filter]);
  const mappedSelection = shown.includes(selected) ? selected : undefined;
  const predicted = spots.map((spot) => spot.predicted).filter(Number.isFinite);
  return (
    <Workspace title="Command Center" description="Find the stations most exposed to parking-related congestion.">
      <div className="stat-grid">
        <Stat label="Locations in model" value={spots.length ? formatValue(spots.length) : null} />
        <Stat label="High risk locations" value={spots.length ? formatValue(spots.filter((spot) => spot.severity === 'High').length) : null} />
        <Stat label="Expected violations" value={predicted.length ? formatValue(predicted.reduce((sum, value) => sum + value, 0)) : null} detail="Across listed locations" />
      </div>
      <div className="operations-grid">
        <section className="panel" aria-labelledby="map-heading">
          <div className="panel-head">
            <div><h2 id="map-heading">Bengaluru station map</h2><p>{shown.filter((spot) => spot.position).length} mapped locations</p></div>
            <button className="button" type="button" onClick={() => { setSearch(''); setFilter(''); select(''); }}>Reset view</button>
          </div>
          <TrafficMap spots={shown} selected={mappedSelection} onSelect={select} />
          <div className="map-legend" aria-label="Risk levels">
            {['High', 'Elevated', 'Lower'].map((value) => <Severity key={value} value={value} />)}
          </div>
        </section>
        <section className="panel" aria-labelledby="shortlist">
          <div className="panel-head"><h2 id="shortlist">Priority locations</h2></div>
          <div className="list-filters">
            <label className="search-field"><Search size={16} aria-hidden="true" /><input aria-label="Search locations" placeholder="Find a station" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <select aria-label="Risk level" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All risk levels</option>{['High', 'Elevated', 'Lower', 'Unrated'].map((level) => <option key={level}>{level}</option>)}
            </select>
          </div>
          {selected && <div className="station-summary">
            <strong>{selected.name}</strong><Severity value={selected.severity} />
            <p>{formatValue(selected.predicted)} expected violations</p>
            <div className="actions">
              <Link className="button primary" to={trafficLink('/hotspots', selected.name)}>Investigate</Link>
              <Link className="button" to={trafficLink('/predictive', selected.name)}>View forecast</Link>
            </div>
          </div>}
          {name && !selected && !loading && <p className="panel-message">That station is unavailable in the current data source.</p>}
          <ul className="station-list">
            {shown.map((spot) => <li key={spot.name}>
              <button type="button" onClick={() => select(spot.name)} aria-pressed={spot === selected}>
                <span><strong>{spot.name}</strong><small>{formatValue(spot.predicted)} expected violations</small></span>
                <Severity value={spot.severity} />
              </button>
            </li>)}
          </ul>
          {!shown.length && <p className="panel-message">{loading ? 'Loading stations…' : 'No stations match this view.'}</p>}
        </section>
      </div>
    </Workspace>
  );
}
