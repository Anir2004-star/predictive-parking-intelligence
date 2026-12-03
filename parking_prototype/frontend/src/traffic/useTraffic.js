import { useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TrafficContext } from './TrafficContext';

export function useTraffic() {
  return useContext(TrafficContext);
}

export function useStation(defaultToFirst = false) {
  const { spots } = useTraffic();
  const [params, setParams] = useSearchParams();
  const name = params.get('station') || '';
  const selected = name ? spots.find((spot) => spot.name === name) : defaultToFirst ? spots[0] : undefined;
  function select(station) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (station) next.set('station', station);
      else next.delete('station');
      return next;
    });
  }
  return { name, selected, select };
}
