import { lazy, Suspense, useEffect, useState } from 'react';
import { ChartNoAxesCombined, CircleAlert, MapPin, MessagesSquare, Pause, Play, Radio, RotateCcw, SkipForward } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Home.css';

const InterchangeFilm = lazy(() => import('../components/InterchangeFilm'));
const sceneCaptions = {
  flow: 'Traffic moves through the interchange.',
  queue: 'A vehicle stops near the curb. Traffic queues behind it.',
  reveal: 'The queue extends back along the approach road.',
  end: 'The queue extends back along the approach road.',
};

const destinations = [
  { to: '/dashboard', title: 'Command center', description: 'Monitor traffic and parking violations.', icon: Radio },
  { to: '/hotspots', title: 'Hotspot intelligence', description: 'Investigate congestion by location.', icon: MapPin },
  { to: '/predictive', title: 'Predictive analytics', description: 'Explore traffic forecasts and peak periods.', icon: ChartNoAxesCombined },
  { to: '/incident-response', title: 'Incident response', description: 'Review incidents and response priorities.', icon: CircleAlert },
  { to: '/copilot', title: 'Parking copilot', description: 'Ask questions about parking and traffic.', icon: MessagesSquare },
];

function InterchangeStill() {
  return (
    <div className="home-art-still" aria-hidden="true">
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

function InterchangeArtwork() {
  const [status, setStatus] = useState('loading');
  const [stage, setStage] = useState('flow');
  const [playback, setPlayback] = useState(() => ({
    run: 0,
    mode: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'wide' : 'playing',
  }));

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    function handleMotionChange(event) {
      if (event.matches) setPlayback((current) => ({ ...current, mode: 'wide' }));
    }
    media.addEventListener('change', handleMotionChange);
    return () => media.removeEventListener('change', handleMotionChange);
  }, []);

  const atEnd = stage === 'end';
  const playing = playback.mode === 'playing' && !atEnd;

  return (
    <figure className="home-art">
      <div className="home-film-view">
        {status !== 'ready' && <InterchangeStill />}
        {status !== 'fallback' && (
          <Suspense fallback={null}>
            <InterchangeFilm playback={playback} onStage={setStage} onStatus={setStatus} />
          </Suspense>
        )}
      </div>
      <figcaption className="home-film-caption">
        <div>
          <span className="home-scene-label">Illustrative scene</span>
          <p>{status === 'ready' ? sceneCaptions[stage] : 'A stopped vehicle can reduce lane capacity and create a queue.'}</p>
        </div>
        {status === 'ready' && (
          <div className="home-film-controls">
            <button className="button" type="button" onClick={() => setPlayback((current) => atEnd
              ? { run: current.run + 1, mode: 'playing' }
              : { ...current, mode: playing ? 'paused' : 'playing' })}>
              {atEnd ? <RotateCcw size={16} aria-hidden="true" /> : playing
                ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {atEnd ? 'Replay' : playing ? 'Pause' : 'Play'}
            </button>
            {!atEnd && (
              <button className="button" type="button" onClick={() => setPlayback((current) => ({ ...current, mode: 'wide' }))}>
                <SkipForward size={16} aria-hidden="true" /> Wide view
              </button>
            )}
          </div>
        )}
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-hero-copy">
          <p className="home-kicker"><MapPin size={16} aria-hidden="true" /> Bengaluru Traffic Intelligence</p>
          <h1 id="home-heading">One blocked lane.<br /><em>A city feels it.</em></h1>
          <p className="home-intro">Find where parking squeezes Bengaluru’s roads, when pressure peaks, and what a response could look like.</p>
          <Link className="button home-cta" to="/dashboard"><Radio size={18} aria-hidden="true" /> Open Command Center</Link>
        </div>
        <InterchangeArtwork />
      </section>

      <section className="home-destinations" aria-labelledby="home-tools-heading">
        <h2 id="home-tools-heading">From the road to the response</h2>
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
