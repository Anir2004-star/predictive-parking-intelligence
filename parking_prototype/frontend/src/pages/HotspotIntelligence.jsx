import { Link } from 'react-router-dom';
import { trafficLink } from '../traffic/api';
import { useStation, useTraffic } from '../traffic/useTraffic';
import { formatValue, Severity, Stat, StationPicker, Workspace } from '../traffic/Workspace';
import TrafficMap from '../traffic/TrafficMap';

export default function HotspotIntelligence() {
  const { loading } = useTraffic();
  const { name, selected, select } = useStation(true);

  return (
    <Workspace title="Hotspot Intelligence" description="Inspect what the model estimates for an individual location.">
      <div className="work-toolbar"><StationPicker name={name || selected?.name || ''} onChange={select} />
        <Link className="button" to={trafficLink('/dashboard', selected?.name)}>Open in Command Center</Link>
      </div>
      {!selected ? <p className="panel panel-message">{loading ? 'Loading station details…' : 'Choose a location available in this data source.'}</p> :
        <div className="operations-grid">
          <section className="panel">
            <div className="panel-head"><div><h2>{selected.name}</h2><p>Station location</p></div><Severity value={selected.severity} /></div>
            <TrafficMap spots={[selected]} selected={selected} onSelect={select} />
          </section>
          <section className="panel panel-body stack">
            <h2>Model assessment</h2>
            <div className="stat-grid two">
              <Stat label="Risk index" value={selected.risk === null ? null : selected.risk + '/100'} />
              <Stat label="Expected violations" value={formatValue(selected.predicted)} />
            </div>
            <div className="evidence">
              <h3>Available evidence</h3>
              <p>The risk index ranks locations using the estimated violation count. This feed does not provide feature attribution or confirm a specific cause.</p>
              <p>{selected.position ? 'Station coordinates locate the model area. Verify the affected road before acting.' : 'Coordinates are unavailable for this location.'}</p>
            </div>
            <div className="actions"><Link className="button primary" to={trafficLink('/predictive', selected.name)}>View hourly forecast</Link>
              <Link className="button" to={trafficLink('/incident-response', selected.name)}>Review response</Link></div>
          </section>
        </div>}
    </Workspace>
  );
}
