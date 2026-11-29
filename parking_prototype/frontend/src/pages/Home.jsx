import { ChartNoAxesCombined, CircleAlert, MapPin, MessagesSquare, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Home.css';

const destinations = [
  { to: '/dashboard', title: 'Command center', description: 'Monitor traffic and parking violations.', icon: Radio },
  { to: '/hotspots', title: 'Hotspot intelligence', description: 'Investigate congestion by location.', icon: MapPin },
  { to: '/predictive', title: 'Predictive analytics', description: 'Explore traffic forecasts and peak periods.', icon: ChartNoAxesCombined },
  { to: '/incident-response', title: 'Incident response', description: 'Review incidents and response priorities.', icon: CircleAlert },
  { to: '/copilot', title: 'Parking copilot', description: 'Ask questions about parking and traffic.', icon: MessagesSquare },
];

function InterchangeArtwork() {
  return (
    <div className="home-art" aria-hidden="true">
      <div className="home-sculpture">
        <div className="home-sculpture-layer home-sculpture-base" />
        <div className="home-sculpture-layer home-sculpture-grid">
          <span className="home-road home-road-north" />
          <span className="home-road home-road-east" />
          <span className="home-loop home-loop-first" />
          <span className="home-loop home-loop-second" />
        </div>
        <div className="home-sculpture-layer home-sculpture-raised">
          <span className="home-road home-road-express" />
          <span className="home-signal home-signal-first" />
          <span className="home-signal home-signal-second" />
          <span className="home-signal home-signal-third" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-hero-copy">
          <p className="home-kicker"><MapPin size={16} aria-hidden="true" /> Bengaluru Traffic Intelligence</p>
          <h1 id="home-heading">See how<br />Bengaluru <em>moves.</em></h1>
          <p className="home-intro">Find congested corridors, explore traffic forecasts, and track incidents from one place.</p>
          <Link className="home-cta" to="/dashboard"><Radio size={18} aria-hidden="true" /> Open command center</Link>
        </div>
        <InterchangeArtwork />
      </section>

      <section className="home-destinations" aria-labelledby="home-tools-heading">
        <h2 id="home-tools-heading">Explore traffic tools</h2>
        <ul className="home-tool-grid">
          {destinations.map(({ to, title, description, icon: Icon }) => (
            <li key={to}>
              <Link className="home-tool" to={to}>
                <span className="home-tool-icon"><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
