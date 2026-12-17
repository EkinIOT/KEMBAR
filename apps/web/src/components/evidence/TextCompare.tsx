import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PairResult, Span } from '@kembar/engine/core';
import { num } from '../../lib/format';

interface Seg {
  start: number;
  end: number;
  ids: number[];
}

/** Gabungkan rentang yang tumpang-tindih supaya satu kata tidak distabilo dua kali. */
function merge(spans: { span: Span; id: number }[], text: string): Seg[] {
  const sorted = [...spans].sort((x, y) => x.span.start - y.span.start);
  const out: Seg[] = [];
  for (const { span, id } of sorted) {
    const last = out[out.length - 1];
    // Rentang yang hanya dipisah spasi digabung agar stabilonya tidak terputus.
    if (last && (span.start <= last.end || /^\s{0,2}$/.test(text.slice(last.end, span.start)))) {
      last.end = Math.max(last.end, span.end);
      last.ids.push(id);
    } else out.push({ start: span.start, end: span.end, ids: [id] });
  }
  return out;
}

function render(text: string, segs: Seg[], current: number): ReactNode[] {
  const nodes: ReactNode[] = [];
  let at = 0;
  segs.forEach((s, i) => {
    if (s.start > at) nodes.push(text.slice(at, s.start));
    nodes.push(
      <mark key={i} data-p={s.ids.join(' ')} data-current={s.ids.includes(current)} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
        {text.slice(s.start, s.end)}
      </mark>,
    );
    at = s.end;
  });
  if (at < text.length) nodes.push(text.slice(at));
  return nodes;
}

export function TextCompare({ pair, nameA, nameB, textA, textB }: { pair: PairResult; nameA: string; nameB: string; textA: string; textB: string }) {
  const passages = pair.text.passages;
  const [cur, setCur] = useState(0);
  const [animate, setAnimate] = useState(true);
  const refA = useRef<HTMLDivElement>(null);
  const refB = useRef<HTMLDivElement>(null);

  const segA = useMemo(() => merge(passages.map((p, id) => ({ span: p.a, id })), textA), [passages, textA]);
  const segB = useMemo(() => merge(passages.map((p, id) => ({ span: p.b, id })), textB), [passages, textB]);

  useEffect(() => {
    const t = setTimeout(() => setAnimate(false), 1400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    for (const box of [refA.current, refB.current]) {
      const m = box?.querySelector<HTMLElement>(`mark[data-current="true"]`);
      if (box && m) box.scrollTo({ top: Math.max(0, m.offsetTop - 48), behavior: 'smooth' });
    }
  }, [cur]);

  if (passages.length === 0)
    return (
      <p className="empty-evidence">
        Tidak ada kalimat identik di luar teks template. {num(pair.text.templateShingles)} potongan kalimat template pokja diabaikan.
      </p>
    );

  const totalWords = passages.reduce((s, p) => s + p.words, 0);

  return (
    <>
      <details className="more"><summary>Cara membaca perbandingan ini</summary><p className="explain">
        Bagian yang distabilo muncul kata per kata di kedua dokumen. Kalimat yang juga dipakai sebagian besar penawar lain atau ada di
        dokumen pemilihan dianggap template dan tidak distabilo ({num(pair.text.templateShingles)} potongan diabaikan).
      </p></details>
      <div className="passage-nav">
        <button className="btn btn-sm" type="button" onClick={() => setCur((c) => (c - 1 + passages.length) % passages.length)} aria-label="Bagian sama sebelumnya">
          Sebelumnya
        </button>
        <span aria-live="polite">
          Bagian {cur + 1} dari {passages.length}, {num(passages[cur].words)} kata. Total {num(totalWords)} kata sama.
        </span>
        <button className="btn btn-sm" type="button" onClick={() => setCur((c) => (c + 1) % passages.length)} aria-label="Bagian sama berikutnya">
          Berikutnya
        </button>
      </div>
      <div className="compare">
        <div className="doc-col">
          <h3>{nameA}</h3>
          <div className="doc" ref={refA} data-animate={animate} tabIndex={0} aria-label={`Teks dokumen ${nameA}`}>
            {render(textA, segA, cur)}
          </div>
        </div>
        <div className="doc-col">
          <h3>{nameB}</h3>
          <div className="doc" ref={refB} data-animate={animate} tabIndex={0} aria-label={`Teks dokumen ${nameB}`}>
            {render(textB, segB, cur)}
          </div>
        </div>
      </div>
    </>
  );
}
