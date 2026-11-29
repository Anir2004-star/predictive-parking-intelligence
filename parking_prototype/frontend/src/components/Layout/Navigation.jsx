import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, ChartNoAxesCombined, CircleAlert, House, MapPin, Menu, MessagesSquare, Radio, X } from 'lucide-react';

const links = [
  { path: '/', label: 'Home', icon: House },
  { path: '/dashboard', label: 'Command center', icon: Radio },
  { path: '/hotspots', label: 'Hotspot intelligence', icon: MapPin },
  { path: '/predictive', label: 'Predictive analytics', icon: ChartNoAxesCombined },
  { path: '/incident-response', label: 'Incident response', icon: CircleAlert },
  { path: '/copilot', label: 'Parking copilot', icon: MessagesSquare },
];

export default function Navigation() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`nav-sidebar traffic-sidebar${collapsed ? ' traffic-sidebar-collapsed' : ''}`}>
      <div className="nav-header traffic-nav-header">
        <NavLink to="/" className="traffic-brand">
          <span className="traffic-brand-icon"><Activity size={20} aria-hidden="true" /></span>
          <span><strong>Bengaluru</strong><small>Traffic Intelligence</small></span>
        </NavLink>
        <button type="button" className="traffic-nav-toggle" onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Show navigation' : 'Hide navigation'}
          aria-expanded={!collapsed} aria-controls="traffic-navigation">
          {collapsed ? <Menu size={19} /> : <X size={19} />}
        </button>
      </div>
      <nav id="traffic-navigation" aria-label="Main navigation" className="nav-menu" hidden={collapsed}>
        {links.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className="nav-item">
            <Icon size={18} aria-hidden="true" /> {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
