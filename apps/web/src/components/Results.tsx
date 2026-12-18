import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AnalysisResult, PairResult } from '@kembar/engine/core';
import { LEVEL_LABEL, num, SIGNAL_LABEL } from '../lib/format';
import { buildReport, download, nameOf, type ReviewNote } from '../lib/report';
import type { QueueItem, Rejected } from '../lib/pipeline';
import { Icon } from './Logo';
import { Review } from './Review';
import { PairGraph } from './PairGraph';
import { PairDetail } from './PairDetail';

type MinLevel = 'rendah' | 'sedang' | 'tinggi';
const RANK = { rendah: 0, sedang: 1, tinggi: 2 } as const;
const pairKey = (p: PairResult) => `${p.a}-${p.b}`;

interface Props {
  result: AnalysisResult;
  packageName: string;
  onReset: () => void;
  resetLabel?: string;
  failed?: QueueItem[];
  rejected?: Rejected[];
  before?: ReactNode;
  condition?: string;
}

export function Results(props: Props) {
  const [notes, setNotes] = useState<Record<string, ReviewNote>>({});
  return <Findings {...props} key={props.condition} notes={notes}
    update={(key, note) => setNotes(prev => ({ ...prev, [key]: note }))} />;
}

function Findings({
  result, packageName, onReset, resetLabel = 'Periksa paket lain',
  failed = [], rejected = [], before, notes, update,
}: Props & { notes: Record<string, ReviewNote>; update: (key: string, note: ReviewNote) => void }) {
  const uid = useId();
  const overview = useRef<HTMLDivElement>(null);
  const reviewed = Object.values(notes).filter(n => n.checked).length;
  const [confirmReset, setConfirmReset] = useState(false);
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const hasFlag = result.pairs.some((p) => p.level !== 'rendah');
  const [minLevel, setMinLevel] = useState<MinLevel>(hasFlag ? 'sedang' : 'rendah');
  const [selected, setSelected] = useState<string>(result.pairs[0] ? pairKey(result.pairs[0]) : '');
  const [showAll, setShowAll] = useState(false);
  const detailRef = useRef<HTMLElement>(null);

  const visible = useMemo(() => result.pairs.filter((p) => RANK[p.level] >= RANK[minLevel]), [result, minLevel]);
  const current = visible.find(p => pairKey(p) === selected) ?? visible[0];
  const index = visible.indexOf(current);
  const listed = showAll ? visible : visible.slice(0, 8);
  const currentKey = current ? pairKey(current) : '';
  const fileCount = result.bidders.reduce((s, b) => s + b.files.length, 0);
  const counts = {
    tinggi: result.pairs.filter((p) => p.level === 'tinggi').length,
    sedang: result.pairs.filter((p) => p.level === 'sedang').length,
  };

  const select = (k: string, scroll: boolean) => {
    setSelected(k);
    if (visible.findIndex(p => pairKey(p) === k) >= 8) setShowAll(true);
    if (scroll) requestAnimationFrame(() => {
      detailRef.current?.focus({ preventScroll: true });
      detailRef.current?.scrollIntoView({ behavior: motion, block: 'start' });
    });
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
    <div className="results">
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
              <dt>Waktu hitung</dt>
              <dd>{num(result.durationMs < 1000 ? result.durationMs : result.durationMs / 1000, result.durationMs < 1000 ? 0 : 1)} {result.durationMs < 1000 ? 'ms' : 'detik'}</dd>
            </div>
            <div><dt>Ditinjau</dt><dd>{reviewed} / {result.pairs.length}</dd></div>
          </dl>
        </div>
        <div className="actions">
          <button
            className="btn btn-sm"
            type="button"
            onClick={async () => download(`laporan-kembar-${Date.now()}.json`, await buildReport(result, packageName, notes), 'application/json')}
          >
            Unduh JSON
          </button>
          <button className="btn btn-sm" type="button" onClick={() => window.print()}>
            Cetak
          </button>
          <button className="btn btn-sm btn-primary" type="button" onClick={() => Object.values(notes).some(n => n.text || n.checked) ? setConfirmReset(true) : onReset()}>
            {resetLabel}
          </button>
        </div>
      </header>

      {confirmReset && <div className="notice no-print" role="alert">
        <p>Ganti paket dan hapus semua catatan sesi ini? Unduh JSON dahulu jika ingin menyimpannya.</p>
        <div className="actions">
          <button className="btn btn-sm" type="button" onClick={() => setConfirmReset(false)}>Batal</button>
          <button className="btn btn-sm" type="button" onClick={onReset}>Hapus dan lanjutkan</button>
        </div>
      </div>}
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

      <div className="overview" ref={overview} tabIndex={-1}>
        <section className="sheet panel graph" aria-labelledby={uid + "-peta"}>
          <div className="panel-head">
            <h2 id={uid + "-peta"}>Peta hubungan penawar</h2>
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

        <section className="sheet panel" aria-labelledby={uid + "-daftar"}>
          <div className="panel-head">
            <h2 id={uid + "-daftar"}>Daftar pasangan</h2>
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
                    <input type="radio" name={uid + "-minlevel"} checked={minLevel === v} onChange={() => { setMinLevel(v); setShowAll(false); setSelected(''); }} />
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
                    aria-pressed={pairKey(p) === currentKey}
                    onClick={() => select(pairKey(p), true)}
                  >
                    <span className="pair-names">
                      {nameOf(result, p.a)} <span style={{ fontWeight: 400, color: 'var(--graphite)' }}>dan</span> {nameOf(result, p.b)}
                    </span>
                    <span className="pair-signals">
                      {(Object.keys(SIGNAL_LABEL) as (keyof typeof SIGNAL_LABEL)[])
                        .filter(key => p.features[key] >= .3).map(key => SIGNAL_LABEL[key]).join(' · ') || 'Tidak ada jejak kuat'}
                    </span>
                    <span className="meter">
                      <span className="level" data-level={p.level}>{LEVEL_LABEL[p.level]}</span>
                      {notes[pairKey(p)]?.checked ? '✓ Ditinjau' : notes[pairKey(p)]?.text ? 'Ada catatan' : 'Lihat bukti →'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {visible.length > 8 && (
            <button className="btn btn-sm btn-quiet more-pairs" type="button" onClick={() => { if (showAll && index >= 8) setSelected(''); setShowAll(!showAll); }}>
              {showAll ? 'Ringkas daftar' : `Tampilkan ${visible.length - 8} pasangan lain`}
            </button>
          )}
        </section>
      </div>

      {current && (
        <section ref={detailRef} tabIndex={-1} className="sheet detail" aria-labelledby={uid + "-detail-judul"}>
          <div className="pair-nav no-print">
            <button type="button" className="help" onClick={() => {
              overview.current?.focus({ preventScroll: true });
              overview.current?.scrollIntoView({ behavior: motion });
            }}><Icon name="back"/> Kembali ke peta</button>
            <div className="actions">
              <span aria-live="polite">Pasangan {index + 1} dari {visible.length}</span>
              <button type="button" className="theme-toggle" disabled={index === 0} aria-label="Pasangan sebelumnya" onClick={() => select(pairKey(visible[index - 1]), true)}><Icon name="back"/></button>
              <button type="button" className="theme-toggle" disabled={index === visible.length - 1} aria-label="Pasangan berikutnya" onClick={() => select(pairKey(visible[index + 1]), true)}><Icon name="arrow"/></button>
            </div>
          </div>
          <PairDetail key={currentKey} result={result} pair={current} uid={uid}/>
          <Review key={'review-' + currentKey} pair={current} value={notes[currentKey]} onChange={note => update(currentKey, note)}/>
          {(notes[currentKey]?.text || notes[currentKey]?.checked) && <p className="print-note">Catatan pemeriksa · {notes[currentKey].checked ? 'Sudah ditinjau' : 'Dalam tinjauan'}<br/>{notes[currentKey].text}</p>}
        </section>
      )}
    </div>
  );
}
