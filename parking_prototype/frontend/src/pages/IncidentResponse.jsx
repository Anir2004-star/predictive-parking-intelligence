import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Truck } from 'lucide-react';
import { trafficLink } from '../traffic/api';
import { useStation, useTraffic } from '../traffic/useTraffic';
import { formatValue, Severity, StationPicker, Workspace } from '../traffic/Workspace';

function Scenario({ station }) {
  const [status, setStatus] = useState('review');
  const [checks, setChecks] = useState({});
  const checklist = ['Confirm that a vehicle is blocking the lane.', 'Identify a safe area for the response team.'];
  const steps = ['Review location', 'Simulate dispatch', 'Simulate clearance'];
  const index = { review: 0, flagged: 0, dispatched: 1, cleared: 2 }[status];

  return (
    <div className="operations-grid response-grid">
      <section className="panel panel-body stack">
        <div className="station-title"><h2>{station.name}</h2><Severity value={station.severity} /></div>
        <p>{formatValue(station.predicted)} expected violations from the selected data source.</p>
        <h3>Review checklist</h3>
        {checklist.map((label) => <label className="check-item" key={label}>
          <input type="checkbox" checked={Boolean(checks[label])} disabled={index > 0}
            onChange={(event) => setChecks((current) => ({ ...current, [label]: event.target.checked }))} />
          {label}
        </label>)}
        <div className="actions">
          {index === 0 && <>
            <button className="button primary" disabled={!checklist.every((label) => checks[label])} type="button"
              onClick={() => setStatus('dispatched')}><Truck size={17} /> Simulate dispatch</button>
            {status !== 'flagged' && <button className="button" type="button" onClick={() => setStatus('flagged')}>Flag for review</button>}
          </>}
          {status === 'dispatched' && <button className="button primary" type="button" onClick={() => setStatus('cleared')}>
            <ClipboardCheck size={17} /> Simulate clearance</button>}
          {status !== 'review' && <button className="button" type="button" onClick={() => { setStatus('review'); setChecks({}); }}>Reset scenario</button>}
        </div>
        <Link className="text-link" to={trafficLink('/predictive', station.name)}>Review the hourly forecast</Link>
      </section>
      <section className="panel panel-body stack">
        <h2>Scenario timeline</h2>
        <p>Training exercise. Actions here only change this scenario.</p>
        <ol className="response-steps">
          {steps.map((step, stepIndex) => <li key={step} className={stepIndex <= index ? 'reached' : ''}
            aria-current={stepIndex === index ? 'step' : undefined}><span>{stepIndex + 1}</span>{step}</li>)}
        </ol>
        <p className="evidence" role="status">{{ review: 'Ready for review.', flagged: 'Flagged for manual review in this scenario.', dispatched: 'Simulated dispatch recorded.', cleared: 'Simulated clearance recorded. Scenario complete.' }[status]}</p>
      </section>
    </div>
  );
}

export default function IncidentResponse() {
  const { sample, loading } = useTraffic();
  const { name, selected, select } = useStation(true);
  return (
    <Workspace title="Incident Response" description="Walk through a response to a suspected parking obstruction.">
      <div className="work-toolbar"><StationPicker name={name || selected?.name || ''} onChange={select} /><span className="severity" data-level="elevated">Simulation</span></div>
      {selected ? <Scenario key={JSON.stringify([sample, selected.name])} station={selected} />
        : <p className="panel panel-message">{loading ? 'Loading locations…' : 'Choose a location before starting a scenario.'}</p>}
    </Workspace>
  );
}
