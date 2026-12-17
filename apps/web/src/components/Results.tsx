import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { AnalysisResult, PairResult } from '@kembar/engine/core';
import { LEVEL_LABEL, num, prob, SIGNAL_LABEL } from '../lib/format';
import { buildReport, download, nameOf } from '../lib/report';
import type { QueueItem, Rejected } from '../lib/pipeline';
import { PairGraph } from './PairGraph';
import { PairDetail } from './PairDetail';

type MinLevel = 'rendah' | 'sedang' | 'tinggi';
const RANK = { rendah: 0, sedang: 1, tinggi: 2 } as const;
const pairKey = (p: PairResult) => `${p.a}-${p.b}`;

export function Results({
  result,
  packageName,
  onReset,
  resetLabel = 'Periksa paket lain',
  failed = [],
  rejected = [],
  before,
}: {
  result: AnalysisResult;
  packageName: string;
  onReset: () => void;
  resetLabel?: string;
  failed?: QueueItem[];
  rejected?: Rejected[];
  before?: ReactNode;
}) {
  const hasFlag = result.pairs.some((p) => p.level !== 'rendah');
  const [minLevel, setMinLevel] = useState<MinLevel>(hasFlag ? 'sedang' : 'rendah');
  const [selected, setSelected] = useState<string>(result.pairs[0] ? pairKey(result.pairs[0]) : '');
  const [showAll, setShowAll] = useState(false);
  const detailRef = useRef<HTMLElement>(null);

  const visible = useMemo(() => result.pairs.filter((p) => RANK[p.level] >= RANK[minLevel]), [result, minLevel]);
  const listed = showAll ? visible : visible.slice(0, 8);
  const current = result.pairs.find((p) => pairKey(p) === selected) ?? result.pairs[0];
  const fileCount = result.bidders.reduce((s, b) => s + b.files.length, 0);
  const counts = {
    tinggi: result.pairs.filter((p) => p.level === 'tinggi').length,
    sedang: result.pairs.filter((p) => p.level === 'sedang').length,
  };

  const select = (k: string, scroll: boolean) => {
    setSelected(k);
    if (scroll) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const flatNames = result.flatToHps.map((id) => nameOf(result, id));
  const warnings = [
    ...(flatNames.length >= 2
      ? [`${flatNames.join(', ')} hanya memberi diskon rata dari HPS. Pola harga di antara mereka tidak dihitung sebagai bukti.`]
      : []),
    ...result.warnings.map((w) => [w.bidder, w.file].filter(Boolean).join(', ') + (w.bidder || w.file ? ': ' : '') + w.message),
    ...failed.map((f) => `${f.path}: ${f.error ?? 'gagal dibaca'}`),
    ...rejected.map((r) => `${r.name}: ${r.reason}`),
  ];

  return (
    <div>
      {before}
      <header className="results-head">
        <div>
          <h1>{packageName}</h1>
          <dl className="facts">
            <div>
              <dt>Penawar</dt>
              <dd>{result.bidders.length}</dd>
            </div>
            <div>
              <dt>Berkas</dt>
              <dd>{fileCount}</dd>
            </div>
            <div>
              <dt>Pasangan diperiksa</dt>
              <dd>{result.pairs.length}</dd>
            </div>
            <div>
              <dt>Indikasi tinggi</dt>
              <dd>{counts.tinggi}</dd>
            </div>
            <div>
              <dt>Indikasi sedang</dt>
              <dd>{counts.sedang}</dd>
            </div>
            <div>
              <dt>Waktu analisis</dt>
              <dd>{num(result.durationMs < 1000 ? result.durationMs : result.durationMs / 1000, result.durationMs < 1000 ? 0 : 1)} {result.durationMs < 1000 ? 'ms' : 'detik'}</dd>
            </div>
          </dl>
        </div>
        <div className="actions">
          <button
            className="btn btn-sm"
            type="button"
            onClick={async () => download(`laporan-kembar-${Date.now()}.json`, await buildReport(result, packageName), 'application/json')}
          >
            Unduh laporan
          </button>
          <button className="btn btn-sm" type="button" onClick={() => window.print()}>
            Cetak
          </button>
          <button className="btn btn-sm btn-primary" type="button" onClick={onReset}>
            {resetLabel}
          </button>
        </div>
      </header>

      {warnings.length > 0 && (
        <div className="notice" role="status">
          <strong>Perlu diperhatikan</strong>
          <ul>
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="overview">
        <section className="sheet panel graph" aria-labelledby="peta">
          <div className="panel-head">
            <h2 id="peta">Peta hubungan penawar</h2>
            <span className="hint">Klik garis untuk melihat buktinya</span>
          </div>
          <PairGraph result={result} minLevel={minLevel} selected={current ? pairKey(current) : ''} onSelect={(k) => select(k, true)} />
          <div className="legend" aria-hidden="true">
            <span>
              <svg width="28" height="10">
                <line x1="2" y1="5" x2="26" y2="5" style={{ stroke: 'var(--edge-high)' }} strokeWidth="4" strokeLinecap="round" />
              </svg>
              Indikasi tinggi
            </span>
            <span>
              <svg width="28" height="10">
                <line x1="2" y1="5" x2="26" y2="5" style={{ stroke: 'var(--edge-mid)' }} strokeWidth="2" strokeLinecap="round" />
              </svg>
              Indikasi sedang
            </span>
            <span>
              <svg width="28" height="10">
                <line x1="2" y1="5" x2="26" y2="5" style={{ stroke: 'var(--graphite)' }} strokeWidth="1" strokeDasharray="3 4" strokeLinecap="round" />
              </svg>
              Indikasi rendah
            </span>
          </div>
        </section>

        <section className="sheet panel" aria-labelledby="daftar">
          <div className="panel-head">
            <h2 id="daftar">Pasangan yang perlu diperiksa</h2>
            <fieldset>
              <legend className="sr-only">Tampilkan indikasi</legend>
              <div className="segmented" role="radiogroup">
                {(
                  [
                    ['rendah', 'Semua'],
                    ['sedang', 'Sedang ke atas'],
                    ['tinggi', 'Tinggi'],
                  ] as const
                ).map(([v, l]) => (
                  <label key={v}>
                    <input type="radio" name="minlevel" checked={minLevel === v} onChange={() => setMinLevel(v)} />
                    <span>{l}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          {visible.length === 0 ? (
            <p className="empty-evidence">
              {minLevel === 'tinggi' ? 'Tidak ada pasangan dengan indikasi tinggi.' : 'Tidak ada pasangan dengan indikasi sedang atau tinggi.'}{' '}
              <button className="btn btn-sm btn-quiet" type="button" onClick={() => setMinLevel('rendah')}>
                Tampilkan semua pasangan
              </button>
            </p>
          ) : (
            <ul className="pairs">
              {listed.map((p) => (
                <li key={pairKey(p)}>
                  <button
                    type="button"
                    className="pair-row"
                    aria-pressed={pairKey(p) === selected}
                    onClick={() => select(pairKey(p), true)}
                  >
                    <span className="pair-names">
                      {nameOf(result, p.a)} <span style={{ fontWeight: 400, color: 'var(--graphite)' }}>dan</span> {nameOf(result, p.b)}
                    </span>
                    <span className="pair-signals">
                      {(Object.keys(SIGNAL_LABEL) as (keyof typeof SIGNAL_LABEL)[]).map((s) => (
                        <span key={s} className="chip" data-on={p.features[s] >= 0.3}>
                          {SIGNAL_LABEL[s]}
                          <span className="sr-only">{p.features[s] >= 0.3 ? ': ditemukan' : ': tidak ditemukan'}</span>
                        </span>
                      ))}
                    </span>
                    <span className="meter">
                      <span className="level" data-level={p.level}>
                        {LEVEL_LABEL[p.level]}
                      </span>
                      <span className="meter-bar" data-level={p.level} aria-hidden="true">
                        <div style={{ width: `${Math.max(3, p.probability * 100)}%` }} />
                      </span>
                      <span className="hint">peluang {prob(p.probability)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {visible.length > 8 && (
            <button className="btn btn-sm btn-quiet more-pairs" type="button" onClick={() => setShowAll((s) => !s)}>
              {showAll ? 'Ringkas daftar' : `Tampilkan ${visible.length - 8} pasangan lain`}
            </button>
          )}
        </section>
      </div>

      {current && (
        <section ref={detailRef} className="sheet detail" aria-labelledby="detail-judul">
          <PairDetail key={pairKey(current)} result={result} pair={current} />
        </section>
      )}
    </div>
  );
}
