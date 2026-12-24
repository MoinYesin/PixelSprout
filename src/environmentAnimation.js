import { useEffect, useMemo, useState } from 'react';
import { tileAssets } from './environmentTiles';

export function useEnvironmentTime(environment, enabled) {
  const [time, setTime] = useState(0);
  const animated = useMemo(() => {
    if (!enabled || !environment || environment.visible === false) return false;
    const ids = new Set(tileAssets(environment.assets).filter(asset => asset.frames.length > 1).map(asset => asset.id));
    if (!ids.size) return false;
    return ['terrain', 'props'].some(layer => {
      const cells = environment.layout?.[layer];
      return Array.isArray(cells) && cells.some(id => ids.has(id));
    });
  }, [enabled, environment]);

  useEffect(() => {
    if (!animated || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tick = () => setTime(performance.now());
    tick();
    const timer = setInterval(tick, 42);
    return () => clearInterval(timer);
  }, [animated]);

  return animated ? time : 0;
}
