import { useEffect, useState } from 'react';

/**
 * Menghitung permintaan jaringan yang bisa membawa data keluar (fetch, XHR, beacon)
 * sejak halaman dibuka. KEMBAR tidak pernah membuatnya, jadi angka ini seharusnya 0.
 * Angka ini dibaca dari Resource Timing API milik peramban, bukan ditulis tetap.
 */
export function useOutboundRequests(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return;
    const isOutbound = (e: PerformanceEntry) =>
      ['fetch', 'xmlhttprequest', 'beacon'].includes((e as PerformanceResourceTiming).initiatorType);
    setCount(performance.getEntriesByType('resource').filter(isOutbound).length);
    const obs = new PerformanceObserver((list) => {
      const n = list.getEntries().filter(isOutbound).length;
      if (n) setCount((c) => c + n);
    });
    obs.observe({ type: 'resource', buffered: false });
    return () => obs.disconnect();
  }, []);
  return count;
}
