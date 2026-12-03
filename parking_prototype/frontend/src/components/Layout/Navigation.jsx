import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Route, X } from 'lucide-react';
import { trafficLink } from '../../traffic/api';

const links = [
  ['/', 'Home'],
  ['/dashboard', 'Command Center'],
  ['/hotspots', 'Hotspots'],
  ['/predictive', 'Forecast'],
  ['/incident-response', 'Response'],
  ['/copilot', 'Copilot'],
];

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const { search } = useLocation();
  const station = new URLSearchParams(search).get('station');
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Route size={22} aria-hidden="true" /></span>
          <span><strong>Bengaluru</strong><small>Traffic Intelligence</small></span>
        </Link>
        <button type="button" className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav id="primary-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Primary">
          {links.map(([to, label]) => <NavLink key={to} end to={trafficLink(to, to !== '/' ? station : null)} onClick={() => setOpen(false)}>{label}</NavLink>)}
        </nav>
      </div>
    </header>
  );
}
