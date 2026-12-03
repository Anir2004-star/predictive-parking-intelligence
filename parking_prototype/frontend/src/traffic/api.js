const base = (import.meta.env.VITE_TRAFFIC_API_URL || 'http://127.0.0.1:5000').replace(/\/+$/, '');

export const number = new Intl.NumberFormat('en-IN');

export async function request(path, options = {}) {
  const result = await fetch(base + path, options);
  const body = await result.json().catch(() => null);
  if (!result.ok) throw new Error(body?.error || body?.response || 'The traffic service is unavailable.');
  if (!body) throw new Error('The traffic service returned an unreadable response.');
  return body;
}

export function trafficLink(path, station) {
  return station ? path + '?' + new URLSearchParams({ station }) : path;
}

export function normalizeHotspots(data) {
  if (!Array.isArray(data?.hotspots)) throw new Error('The traffic service did not return a hotspot list.');
  return data.hotspots.flatMap((item) => {
    if (typeof item?.locationName !== 'string' || !item.locationName.trim()) return [];
    const risk = Number.isFinite(item.impact_score) ? Math.max(0, Math.min(99, Math.round(item.impact_score / 50))) : null;
    const predicted = Number.isFinite(item.total_violations) && item.total_violations >= 0 ? item.total_violations : null;
    const coords = [item.lat, item.lng];
    const position = coords.every(Number.isFinite) && Math.abs(coords[0]) <= 90 && Math.abs(coords[1]) <= 180 ? coords : null;
    const severity = risk === null ? 'Unrated' : risk >= 80 ? 'High' : risk >= 50 ? 'Elevated' : 'Lower';
    return [{ name: item.locationName, risk, predicted, position, severity }];
  }).sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1) || (b.predicted ?? -1) - (a.predicted ?? -1));
}

export function normalizeTimeline(data) {
  if (!Array.isArray(data?.timeline)) throw new Error('The traffic service did not return an hourly profile.');
  const hours = new Map();
  for (const item of data.timeline) {
    if (typeof item?.time !== 'string' || !/^\d{1,2}:00$/.test(item.time)) continue;
    const hour = Number.parseInt(item.time, 10);
    if (hour < 0 || hour > 23 || !Number.isFinite(item.demand) || item.demand < 0) continue;
    hours.set(hour, { hour, time: String(hour).padStart(2, '0') + ':00', demand: item.demand });
  }
  return [...hours.values()].sort((a, b) => a.hour - b.hour);
}

const samples = [
  ['Adugodi', 94, 89, 12.9427, 77.6099],
  ['Madiwala', 86, 78, 12.9234, 77.6151],
  ['Hebbal', 74, 68, 13.0390, 77.5890],
  ['Whitefield', 67, 62, 12.9698, 77.7500],
  ['Indiranagar', 53, 49, 12.9784, 77.6408],
  ['Jayanagar', 43, 40, 12.9308, 77.5838],
];
export const sampleHotspots = normalizeHotspots({
  hotspots: samples.map(([locationName, risk, total_violations, lat, lng]) =>
    ({ locationName, impact_score: risk * 50, total_violations, lat, lng })),
});

export function sampleTimeline(station) {
  const stations = station ? sampleHotspots.filter((item) => item.name === station) : sampleHotspots;
  const total = stations.reduce((sum, item) => sum + item.predicted, 0);
  if (!total) return [];
  return normalizeTimeline({ timeline: Array.from({ length: 24 }, (_, hour) => {
    const morning = Math.exp(-((hour - 9) ** 2) / 7);
    const evening = Math.exp(-((hour - 18) ** 2) / 10);
    return { time: hour + ':00', demand: Math.round(total * (0.16 + morning * 0.64 + evening * 0.84)) };
  }) });
}
