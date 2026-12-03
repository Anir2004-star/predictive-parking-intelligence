import { createContext, useEffect, useState } from 'react';
import { normalizeHotspots, request, sampleHotspots } from './api';

export const TrafficContext = createContext(null);

export function TrafficProvider({ children }) {
  const [sample, setSample] = useState(() => sessionStorage.getItem('traffic-sample') === '1');
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (sample) return undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error('The traffic API timed out.')), 12000);
    request('/api/hotspots', { signal: controller.signal })
      .then(normalizeHotspots)
      .then((spots) => { if (!controller.signal.aborted) setResult({ spots, refresh, receivedAt: Date.now() }); })
      .catch((error) => {
        if (controller.signal.reason?.name === 'AbortError') return;
        setResult({ spots: [], refresh, error: error.message });
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [sample, refresh]);

  function changeSource(value) {
    sessionStorage.setItem('traffic-sample', value ? '1' : '0');
    if (!value) setRefresh((current) => current + 1);
    setSample(value);
  }

  const current = result?.refresh === refresh ? result : null;
  return (
    <TrafficContext.Provider value={{
      sample, changeSource, spots: sample ? sampleHotspots : current?.spots ?? [],
      error: sample ? null : current?.error,
      loading: !sample && !current,
      receivedAt: sample ? null : current?.receivedAt,
      retry: () => setRefresh((value) => value + 1),
    }}>{children}</TrafficContext.Provider>
  );
}
