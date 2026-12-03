export const chapters = [
  { id: 'arrival', label: 'Street level', start: 0, view: 0.8, caption: 'From the edge of the interchange, the flyover and ramp sit above the street.' },
  { id: 'layers', label: 'Road layers', start: 2, view: 6, caption: 'The flyover and ramp rise apart, exposing the lanes underneath.' },
  { id: 'curb', label: 'Curb stop', start: 8, view: 10.5, caption: 'At street level, one vehicle stops where the curb lane should carry traffic.' },
  { id: 'queue', label: 'Queue', start: 12, view: 14, caption: 'Brake lights show where the curb-lane queue spreads. The adjacent lane keeps moving.' },
  { id: 'wide', label: 'Aerial view', start: 15, view: 20, caption: 'From above, you can trace the queue back along the approach to the junction.' },
];

export const duration = chapters.at(-1).view;

export function smooth(start, end, time) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function sceneState(time) {
  return {
    chapter: Math.max(0, chapters.findLastIndex(({ start }) => time >= start)),
    ascent: smooth(0.2, 4.8, time),
    spread: smooth(2.0, 6, time) * (1 - smooth(7.3, 9.7, time)),
    close: smooth(7.7, 10.5, time) * (1 - smooth(14.6, 19.4, time)),
    reveal: smooth(14.6, 19.4, time),
    pressure: smooth(11.4, 14.9, time),
  };
}
