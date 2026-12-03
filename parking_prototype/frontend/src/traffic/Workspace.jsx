import { Activity, CircleAlert, Database, RotateCcw } from 'lucide-react';
import { number } from './api';
import { useTraffic } from './useTraffic';

export function Workspace({ title, description, children }) {
  const { sample, changeSource, loading, error, receivedAt, retry } = useTraffic();
  return (
    <div className="workspace">
      <header className="workspace-heading">
        <div><h1>{title}</h1><p>{description}</p></div>
        <div className="source-switch" role="group" aria-label="Data source">
          <button type="button" aria-pressed={!sample} onClick={() => { if (sample) changeSource(false); }}><Database size={15} /> Model</button>
          <button type="button" aria-pressed={sample} onClick={() => changeSource(true)}>Sample</button>
        </div>
      </header>
      <div className="source-line" role="status">
        <Activity size={15} aria-hidden="true" />
        {sample ? 'Sample data · illustrative values' : loading ? 'Connecting to the traffic model…' :
          error ? 'Model data unavailable' : 'Model estimates · fetched ' + new Date(receivedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'}
      </div>
      {error && (
        <div className="notice" role="alert">
          <CircleAlert size={19} aria-hidden="true" />
          <div><strong>Could not load hotspot data</strong><p>{error}</p></div>
          <button className="button" type="button" onClick={retry}><RotateCcw size={15} /> Retry</button>
          <button className="button" type="button" onClick={() => changeSource(true)}>Use sample data</button>
        </div>
      )}
      {children}
    </div>
  );
}

export function Severity({ value }) {
  return <span className="severity" data-level={value?.toLowerCase()}>{value || 'Unrated'}</span>;
}

export function Stat({ label, value, detail }) {
  return <div className="stat"><span>{label}</span><strong>{value ?? '—'}</strong>{detail && <small>{detail}</small>}</div>;
}

export function StationPicker({ name, onChange, citywide = false }) {
  const { spots, loading } = useTraffic();
  const resolved = spots.some((spot) => spot.name === name);
  return (
    <label className="field">Location
      <select value={name} onChange={(event) => onChange(event.target.value)} disabled={loading && !name}>
        <option value="">{citywide ? 'All stations' : 'Choose a station'}</option>
        {name && !resolved && <option value={name}>{name} (not in list)</option>}
        {[...spots].sort((a, b) => a.name.localeCompare(b.name)).map((spot) =>
          <option key={spot.name} value={spot.name}>{spot.name}</option>)}
      </select>
    </label>
  );
}

export function formatValue(value) {
  return Number.isFinite(value) ? number.format(value) : '—';
}
