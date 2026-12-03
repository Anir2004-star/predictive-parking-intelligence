import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import Navigation from './components/Layout/Navigation';
import { TrafficProvider } from './traffic/TrafficContext';
import Home from './pages/Home';

const CommandCenter = lazy(() => import('./pages/CommandCenter'));
const HotspotIntelligence = lazy(() => import('./pages/HotspotIntelligence'));
const PredictiveAnalytics = lazy(() => import('./pages/PredictiveAnalytics'));
const IncidentResponse = lazy(() => import('./pages/IncidentResponse'));
const Copilot = lazy(() => import('./pages/Copilot'));

function Shell() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navigation />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<p className="route-loading" role="status">Opening workspace…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}

function Operations() {
  return <TrafficProvider><Outlet /></TrafficProvider>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route element={<Operations />}>
            <Route path="dashboard" element={<CommandCenter />} />
            <Route path="hotspots" element={<HotspotIntelligence />} />
            <Route path="predictive" element={<PredictiveAnalytics />} />
            <Route path="incident-response" element={<IncidentResponse />} />
            <Route path="copilot" element={<Copilot />} />
          </Route>
          <Route path="*" element={<div className="workspace"><h1>Page not found</h1><Link className="button primary" to="/">Return home</Link></div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
