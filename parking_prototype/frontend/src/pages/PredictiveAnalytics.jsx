import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { normalizeTimeline, request, sampleTimeline, trafficLink } from '../traffic/api';
import { useStation, useTraffic } from '../traffic/useTraffic';
import { formatValue, Stat, StationPicker, Workspace } from '../traffic/Workspace';

export default function PredictiveAnalytics() {
  const { sample } = useTraffic();
  const { name, select } = useStation();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([name, revision]);

  useEffect(() => {
    if (sample) return undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error('The forecast request timed out.')), 12000);
    request(trafficLink('/api/predict_timeline', name), { signal: controller.signal })
      .then(normalizeTimeline)
      .then((values) => { if (!controller.signal.aborted) setResult({ key, values }); })
      .catch((error) => { if (controller.signal.reason?.name !== 'AbortError') setResult({ key, error: error.message }); })
      .finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [key, name, sample]);

  const current = result?.key === key ? result : null;
  const values = sample ? sampleTimeline(name) : current?.values ?? [];
  const peak = values.reduce((top, item) => !top || item.demand > top.demand ? item : top, null);

  return (
    <Workspace title="Predictive Analytics" description="Find the hours when expected parking pressure is highest.">
      <div className="work-toolbar"><StationPicker name={name} onChange={select} citywide />
        {name && <Link className="button primary" to={trafficLink('/incident-response', name)}>Review response</Link>}
      </div>
      <div className="stat-grid">
        <Stat label="Forecast area" value={name || 'All stations'} />
        <Stat label="Peak hour" value={peak?.time} />
        <Stat label="Expected violations at peak" value={peak ? formatValue(peak.demand) : null} />
      </div>
      <section className="panel">
        <div className="panel-head"><div><h2>Hourly profile</h2><p>Expected violations by hour of day</p></div></div>
        {values.length ? <>
          <div className="forecast-chart" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={values} margin={{ top: 20, right: 20, bottom: 8, left: 8 }}>
                <defs><linearGradient id="demand-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b8572b" stopOpacity={0.35} /><stop offset="100%" stopColor="#b8572b" stopOpacity={0.02} />
                </linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#e8ddce" />
                <XAxis dataKey="time" interval="preserveStartEnd" minTickGap={24} tick={{ fill: '#655248' }} />
                <YAxis allowDecimals={false} tick={{ fill: '#655248' }} width={55} />
                <Tooltip labelFormatter={(value) => 'Hour ' + value} formatter={(value) => [formatValue(value), 'Expected violations']} />
                <Area type="monotone" dataKey="demand" stroke="#aa4925" strokeWidth={3} fill="url(#demand-fill)" isAnimationActive={false} />
                <ReferenceDot x={peak.time} y={peak.demand} r={5} fill="#aa4925" stroke="#fff7ec" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <details className="data-details">
            <summary>View hourly values</summary>
            <div className="hour-grid">{values.map((item) => <div key={item.time}><span>{item.time}</span><strong>{formatValue(item.demand)}</strong></div>)}</div>
          </details>
        </> : <div className="panel-message" role="status">
          {sample ? 'No sample profile is available for this station.' : !current ? 'Loading hourly profile…' : current.error || 'No hourly values were returned.'}
          {!sample && current?.error && <button type="button" className="button" onClick={() => setRevision((value) => value + 1)}>Retry profile</button>}
        </div>}
      </section>
      {name && <div className="actions route-actions"><Link className="button" to={trafficLink('/hotspots', name)}>Inspect hotspot</Link>
        <Link className="button" to={trafficLink('/dashboard', name)}>Open on map</Link></div>}
    </Workspace>
  );
}
