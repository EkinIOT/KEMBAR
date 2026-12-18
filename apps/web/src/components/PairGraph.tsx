import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { SimulationNodeDatum } from 'd3-force';
import type { AnalysisResult } from '@kembar/engine/core';

const W = 560;
const H = 360;
const RANK = { rendah: 0, sedang: 1, tinggi: 2 } as const;
const COLOR = { tinggi: 'var(--edge-high)', sedang: 'var(--edge-mid)', rendah: 'var(--edge-low)' } as const;

interface Node extends SimulationNodeDatum {
  id: string;
  name: string;
}

const shortName = (n: string) => n.replace(/^(PT|CV|UD|Koperasi)\.?\s+/i, '');

function wrapLabel(s: string): string[] {
  const words = s.split(' ');
  if (s.length <= 16 || words.length === 1) return [s];
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

export function PairGraph({
  result,
  minLevel,
  selected,
  onSelect,
}: {
  result: AnalysisResult;
  minLevel: keyof typeof RANK;
  selected: string;
  onSelect: (key: string) => void;
}) {
  // Penawar disusun melingkar. Urutannya diambil dari pasangan terkuat lebih dulu,
  // jadi penawar yang saling terkait duduk bersebelahan dan garisnya pendek.
  const layout = useMemo(() => {
    const order: string[] = [];
    for (const p of [...result.pairs].sort((x, y) => y.probability - x.probability))
      for (const id of [p.a, p.b]) if (!order.includes(id)) order.push(id);
    for (const b of result.bidders) if (!order.includes(b.id)) order.push(b.id);
    const n = order.length;
    const R = Math.min(W / 2 - 136, H / 2 - 60);
    // Putar lingkaran supaya pasangan teratas berada simetris di bagian atas.
    const start = -Math.PI / 2 - (n > 1 ? Math.PI / n : 0);
    const nodes: Node[] = order.map((id, i) => {
      const ang = start + (i / n) * Math.PI * 2;
      return { id, name: result.bidders.find((b) => b.id === id)!.name, x: W / 2 + Math.cos(ang) * R, y: H / 2 + Math.sin(ang) * R, index: i };
    });
    const pos = new Map(nodes.map((nd) => [nd.id, { x: nd.x!, y: nd.y!, ang: start + (nd.index! / n) * Math.PI * 2 }]));
    return { nodes, pos };
  }, [result]);

  const [animate, setAnimate] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setAnimate(false), 3200);
    return () => clearTimeout(t);
  }, [result]);

  const edges = result.pairs
    .filter((p) => RANK[p.level] >= RANK[minLevel])
    .slice()
    .reverse(); // yang paling kuat digambar terakhir, di atas
  const [selA, selB] = selected.split('-');

  const linked = new Set(edges.filter((p) => p.level !== 'rendah').flatMap((p) => [p.a, p.b]));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Peta ${result.bidders.length} penawar. ${edges.length} garis indikasi ditampilkan. Daftar pasangan di sebelahnya berisi informasi yang sama.`}>
      {edges.map((p, i) => {
        const a = layout.pos.get(p.a)!;
        const b = layout.pos.get(p.b)!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const key = `${p.a}-${p.b}`;
        const isSel = key === selected;
        const width = p.level === 'tinggi' ? 2.5 + 1.5 * p.probability : p.level === 'sedang' ? 2 : 1;
        return (
          <g key={key} onClick={() => onSelect(key)}>
            {isSel && <line className="halo" x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={width + 7} />}
            <line
              className={`edge${animate ? ' edge-draw' : ''}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              strokeWidth={width}
              strokeDasharray={p.level === 'rendah' && !animate ? '3 5' : undefined}
              style={{ stroke: COLOR[p.level], ...(animate ? ({ '--len': len, '--delay': `${Math.min(i * 0.12, 1.5)}s` } as CSSProperties) : {}) }}
            />
            <line className="edge-hit" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
              <title>
                {p.level} ({p.probability.toFixed(2)})
              </title>
            </line>
          </g>
        );
      })}
      {layout.nodes.map((n) => {
        const p = layout.pos.get(n.id)!;
        const lines = wrapLabel(shortName(n.name)).map(line => line.length > 12 ? line.slice(0, 11) + '…' : line);
        const active = n.id === selA || n.id === selB;
        const cos = Math.cos(p.ang);
        const sin = Math.sin(p.ang);
        const anchor = cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
        const lx = cos * 20;
        const lh = 18;
        const ly = sin * 20 + (sin > 0.3 ? 12 : sin < -0.3 ? -6 - lh * (lines.length - 1) : 5 - (lh * (lines.length - 1)) / 2);
        return (
          <g key={n.id} className="node" data-active={active} data-linked={linked.has(n.id)} transform={`translate(${p.x},${p.y})`}>
            <title>{n.name}</title>
            <circle r={9} />
            <text textAnchor={anchor} x={lx} y={ly}>
              {lines.map((l, i) => (
                <tspan key={i} x={lx} dy={i === 0 ? 0 : lh}>
                  {l}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
