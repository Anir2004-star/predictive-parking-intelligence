import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ChartNoAxesCombined, CircleAlert, Layers3, MapPin, MessagesSquare, Pause, Play, Radio, RotateCcw, RotateCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { chapters, duration, sceneState } from '../components/interchangeTimeline';
import studioImage from '../assets/interchange-studio.png';
import './Home.css';

const InterchangeFilm = lazy(() => import('../components/InterchangeFilm'));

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
          <span className="home-diagram-queue" />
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
  const [nearStage, setNearStage] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [scrolling, setScrolling] = useState(!reduced);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(reduced ? chapters.length - 1 : 0);
  const [atEnd, setAtEnd] = useState(reduced);
  const elapsed = useRef(reduced ? duration : 0);
  const activeChapter = useRef(active);
  const draw = useRef(null);
  const stage = useRef(null);
  const sequence = useRef(null);
  const scrubber = useRef(null);
  const orbit = useRef(0);
  const drag = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNearStage(true);
      observer.disconnect();
    }, { rootMargin: '240px' });
    observer.observe(sequence.current);
    return () => observer.disconnect();
  }, []);

  const drawAt = useCallback((time) => {
    elapsed.current = time;
    draw.current?.(time, orbit.current);
    const motion = sceneState(time);
    const style = stage.current?.style;
    if (style) {
      style.setProperty('--diagram-lift', `${motion.spread * 82}px`);
      style.setProperty('--diagram-mid-lift', `${motion.spread * 37}px`);
      style.setProperty('--diagram-angle', `${-39 + motion.spread * 15 + motion.reveal * 16 - orbit.current * 38}deg`);
      style.setProperty('--diagram-pitch', `${66 - motion.ascent * 18 + motion.close * 11}deg`);
      style.setProperty('--diagram-scale', String(1 + motion.close * 0.23));
      style.setProperty('--queue-fill', String(motion.pressure));
    }
    if (scrubber.current) scrubber.current.value = time.toFixed(1);
    if (activeChapter.current !== motion.chapter) {
      activeChapter.current = motion.chapter;
      setActive(motion.chapter);
    }
  }, []);

  const setRenderer = useCallback((next) => {
    draw.current = next;
    next?.(elapsed.current, orbit.current);
  }, []);

  function seek(time, resetOrbit = true) {
    setScrolling(false);
    setPlaying(false);
    if (resetOrbit) orbit.current = 0;
    setAtEnd(time === duration);
    drawAt(time);
  }

  function rotate(angle) {
    setScrolling(false);
    setPlaying(false);
    orbit.current = Math.max(-1, Math.min(1, angle));
    drawAt(elapsed.current);
  }

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    function handleMotionChange(event) {
      setReduced(event.matches);
      if (!event.matches) return;
      setScrolling(false);
      setPlaying(false);
      setAtEnd(true);
      drawAt(duration);
    }
    media.addEventListener('change', handleMotionChange);
    return () => media.removeEventListener('change', handleMotionChange);
  }, [drawAt]);

  useEffect(() => {
    if (!scrolling || reduced) return undefined;
    const section = sequence.current;
    const figure = stage.current;
    const media = window.matchMedia('(min-width: 761px) and (min-height: 620px)');
    let frame = 0;

    function update() {
      frame = 0;
      if (!media.matches) return;
      const top = section.getBoundingClientRect().top;
      const inset = Number.parseFloat(getComputedStyle(figure).top) || 0;
      const distance = Math.max(1, section.offsetHeight - figure.offsetHeight - inset);
      const time = Math.max(0, Math.min(1, (inset - top) / distance)) * duration;
      if (Math.abs(time - elapsed.current) > 0.001) drawAt(time);
      setAtEnd(time === duration);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    observer.observe(figure);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [drawAt, reduced, scrolling]);

  useEffect(() => {
    drawAt(elapsed.current);
    if (!playing) return undefined;
    let frame;
    let previous;
    function tick(now) {
      const delta = previous === undefined ? 0 : Math.min(0.08, (now - previous) / 1000);
      previous = now;
      const next = Math.min(duration, elapsed.current + delta);
      drawAt(next);
      if (next === duration) {
        setAtEnd(true);
        setPlaying(false);
      } else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [drawAt, playing]);

  return (
    <section className="home-sequence" id="interchange-film" ref={sequence} aria-label="Interactive interchange">
    <figure className="home-art" ref={stage} data-render-status={status}>
      <div className="home-film-view"
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          drag.current = { x: event.clientX, angle: orbit.current, pointer: event.pointerId };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start?.pointer !== event.pointerId || Math.abs(event.clientX - start.x) < 3) return;
          rotate(start.angle + (event.clientX - start.x) / 240);
        }}
        onLostPointerCapture={() => { drag.current = null; }}>
        {status !== 'ready' && <InterchangeStill />}
        {nearStage && status !== 'fallback' && (
          <Suspense fallback={null}>
            <InterchangeFilm onRenderer={setRenderer} onStatus={setStatus} />
          </Suspense>
        )}
        <div className="home-film-overlay">
          <span className="home-film-label"><Layers3 size={16} aria-hidden="true" /> {status === 'ready' ? 'Live 3D model' : 'Animated diagram'}</span>
          <h2>{chapters[active].label}</h2>
          <p>{chapters[active].caption}</p>
        </div>
      </div>
      <figcaption className="home-film-caption">
        <input className="home-film-scrub" ref={scrubber} type="range" min="0" max={duration} step="0.1"
          defaultValue={reduced ? duration : 0} aria-label="Animation position in seconds"
          onChange={(event) => seek(event.target.valueAsNumber, false)} />
        <div className="home-film-toolbar">
          <div className="home-transport" role="group" aria-label="Animation playback and view">
            <button className="button film-play" type="button" onClick={() => {
              if (atEnd) { orbit.current = 0; drawAt(0); setAtEnd(false); }
              setScrolling(false);
              setPlaying(!playing);
            }}>
              {atEnd ? <RotateCcw size={16} aria-hidden="true" /> : playing
                ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {atEnd ? 'Replay' : playing ? 'Pause' : 'Play'}
            </button>
            <button className="button film-orbit" type="button" aria-label="Rotate left" onClick={() => rotate(orbit.current - 0.2)}><RotateCcw size={17} /></button>
            <button className="button film-orbit" type="button" aria-label="Rotate right" onClick={() => rotate(orbit.current + 0.2)}><RotateCw size={17} /></button>
            {!reduced && <button className="button home-scroll-toggle" type="button" aria-pressed={scrolling}
              onClick={() => { setPlaying(false); setScrolling(!scrolling); }}>Follow scroll</button>}
          </div>
          <div className="home-film-controls" role="group" aria-label="Animation chapters">
            {chapters.map((chapter, index) => (
              <button className="button" type="button" key={chapter.id} aria-pressed={index === active} onClick={() => seek(chapter.view)}>
                {chapter.label}
              </button>
            ))}
          </div>
        </div>
        <p className="home-film-note"><span className="home-scroll-hint">Scroll to change the shot. </span>Drag to rotate, or select a chapter.</p>
      </figcaption>
    </figure>
    </section>
  );
}

export default function Home() {
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-heading">
        <img className="home-hero-image" src={studioImage} alt="" width="1672" height="941" fetchPriority="high" />
        <div className="home-hero-copy">
          <p className="home-kicker">Bengaluru Traffic Intelligence</p>
          <h1 id="home-heading">The road beneath <em>the rush.</em></h1>
          <p className="home-intro">Take apart a Bengaluru interchange and follow the traffic queue back to where it begins.</p>
          <div className="home-hero-actions">
            <a className="button home-cta" href="#interchange-film">Explore the interchange</a>
            <Link className="button home-secondary" to="/dashboard">Open Command Center</Link>
          </div>
        </div>
      </section>

      <InterchangeArtwork />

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
