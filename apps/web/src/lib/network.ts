import { useEffect, useState } from 'react';

// Resource Timing mengamati permintaan, tanpa menyimpulkan isi atau arah data.
export function useOutboundRequests(): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return;
    const isOutbound = (e: PerformanceEntry) =>
      ['fetch', 'xmlhttprequest', 'beacon'].includes((e as PerformanceResourceTiming).initiatorType);
    setCount(performance.getEntriesByType('resource').filter(isOutbound).length);
    const obs = new PerformanceObserver((list) => {
      const n = list.getEntries().filter(isOutbound).length;
      if (n) setCount((c) => (c ?? 0) + n);
    });
    obs.observe({ type: 'resource', buffered: false });
    return () => obs.disconnect();
  }, []);
  return count;
}
