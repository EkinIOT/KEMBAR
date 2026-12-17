import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force';
import type { AnalysisResult } from '@kembar/engine/core';

const W = 560;
const H = 380;
const RANK = { rendah: 0, sedang: 1, tinggi: 2 } as const;
const COLOR = { tinggi: '#B42318', sedang: '#9A5B00', rendah: '#8b939c' } as const;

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
  // Tata letak dihitung sekali per hasil, dengan semua pasangan sebagai gaya tarik
  // (makin tinggi peluang, makin dekat), lalu tidak bergerak lagi.
  const layout = useMemo(() => {
    const nodes: Node[] = result.bidders.map((b, i) => {
      const a = (i / result.bidders.length) * Math.PI * 2;
      return { id: b.id, name: b.name, x: Math.cos(a) * 120, y: Math.sin(a) * 100 };
    });
    const links = result.pairs.map((p) => ({ source: p.a, target: p.b, p: p.probability }));
    const sim = forceSimulation(nodes)
      .force(
        'link',
        forceLink<Node, (typeof links)[number]>(links)
          .id((d) => d.id)
          .distance((l) => 135 + 170 * (1 - l.p))
          .strength((l) => 0.05 + 0.6 * l.p),
      )
      .force('charge', forceManyBody().strength(-420))
      .force('x', forceX(0).strength(0.04))
      .force('y', forceY(0).strength(0.06))
      .force('collide', forceCollide(54))
      .stop();
    for (let i = 0; i < 400; i++) sim.tick();

    const xs = nodes.map((n) => n.x!);
    const ys = nodes.map((n) => n.y!);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = { x: 70, top: 58, bottom: 52 };
    const sx = (W - 2 * pad.x) / Math.max(1, maxX - minX);
    const sy = (H - pad.top - pad.bottom) / Math.max(1, maxY - minY);
    const s = Math.min(sx, sy, 1.6);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const pos = new Map(nodes.map((n) => [n.id, { x: W / 2 + (n.x! - cx) * s, y: pad.top + (H - pad.top - pad.bottom) / 2 + (n.y! - cy) * s }]));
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

  // Label ditaruh di sisi yang jauh dari garis, supaya tidak tertimpa.
  const pull = new Map<string, number>();
  for (const p of edges) {
    const a = layout.pos.get(p.a)!;
    const b = layout.pos.get(p.b)!;
    pull.set(p.a, (pull.get(p.a) ?? 0) + Math.sign(b.y - a.y));
    pull.set(p.b, (pull.get(p.b) ?? 0) + Math.sign(a.y - b.y));
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }} role="img" aria-label={`Peta ${result.bidders.length} penawar. ${edges.length} garis indikasi ditampilkan. Daftar pasangan di sebelahnya berisi informasi yang sama.`}>
      {edges.map((p, i) => {
        const a = layout.pos.get(p.a)!;
        const b = layout.pos.get(p.b)!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const key = `${p.a}-${p.b}`;
        const isSel = key === selected;
        const width = p.level === 'tinggi' ? 3 + 5 * p.probability : p.level === 'sedang' ? 3 : 1.5;
        return (
          <g key={key} onClick={() => onSelect(key)}>
            {isSel && <line className="halo" x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={width + 12} />}
            <line
              className={`edge${animate ? ' edge-draw' : ''}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={COLOR[p.level]}
              strokeWidth={width}
              strokeDasharray={p.level === 'rendah' && !animate ? '3 5' : undefined}
              style={animate ? ({ '--len': len, '--delay': `${i * 0.12}s` } as CSSProperties) : undefined}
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
        const lines = wrapLabel(shortName(n.name));
        const active = n.id === selA || n.id === selB;
        const above = (pull.get(n.id) ?? 0) > 0;
        const y0 = above ? -16 - 15 * (lines.length - 1) : 24;
        return (
          <g key={n.id} className="node" data-active={active} transform={`translate(${p.x},${p.y})`}>
            <circle r={8} />
            <text textAnchor="middle" y={y0} fontWeight={active ? 700 : 400}>
              {lines.map((l, i) => (
                <tspan key={i} x={0} dy={i === 0 ? 0 : 15}>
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
