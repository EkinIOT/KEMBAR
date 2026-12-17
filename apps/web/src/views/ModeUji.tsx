import { useEffect, useRef, useState } from 'react';
import { DISGUISES, generateTender, type AnalysisResult, type Disguise, type InputFile, type SynthTender } from '@kembar/engine/core';
import type { QueueItem } from '../lib/pipeline';
import { download, nameOf } from '../lib/report';
import { LEVEL_LABEL } from '../lib/format';
import { Queue } from '../components/Queue';
import { Results } from '../components/Results';

interface Done {
  tender: SynthTender;
  files: InputFile[];
  result: AnalysisResult;
}

const randomSeed = () => Math.floor(Math.random() * 900000) + 100000;

export function ModeUji() {
  const [bidders, setBidders] = useState(6);
  const [colluders, setColluders] = useState(2);
  const [disguise, setDisguise] = useState<Disguise>('paraphrase');
  const [seed, setSeed] = useState(randomSeed);
  const [useHps, setUseHps] = useState(true);
  const [reading, setReading] = useState<QueueItem[] | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [reveal, setReveal] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);

  // Panah bawah muncul selama isi panel masih ada yang tersembunyi di bawah.
  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const check = () => setMoreBelow(el.scrollHeight - el.clientHeight - el.scrollTop > 8);
    check();
    el.addEventListener('scroll', check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      ro.disconnect();
    };
  }, []);

  const scrollFormDown = () => {
    const el = formRef.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  };

  async function go() {
    setReveal(false);
    setDone(null);
    setReading([]);
    const tender = generateTender({ bidders, colluders, disguise, seed });
    const { makeFiles, run } = await import('../lib/pipeline');
    const files = await makeFiles(tender);
    const { result } = await run(files, setReading, { hpsText: useHps ? tender.hpsLines.join('\n') : undefined });
    setReading(null);
    if (result) setDone({ tender, files, result });
  }

  async function downloadZip() {
    if (!done) return;
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    for (const f of done.files) zip.file(f.path, f.data);
    download(`paket-uji-${done.tender.options.seed}.zip`, await zip.generateAsync({ type: 'blob' }), 'application/zip');
  }

  const form = (
    <form
      ref={formRef}
      className="sheet lab-form"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      noValidate
    >
      <div>
        <h1>Mode uji</h1>
        <p className="hint" style={{ marginTop: 6 }}>
          Buat tender fiktif, lalu lihat apakah KEMBAR bisa menemukan yang bersekongkol.
        </p>
      </div>

      <div className="field">
        <label htmlFor="n-bidders">Jumlah penawar</label>
        <input
          id="n-bidders"
          type="number"
          min={3}
          max={10}
          value={bidders}
          onChange={(e) => setBidders(Math.max(3, Math.min(10, Number(e.target.value) || 3)))}
          aria-describedby="n-bidders-hint"
        />
        <span id="n-bidders-hint" className="hint">
          Antara 3 dan 10.
        </span>
      </div>

      <fieldset className="field">
        <legend>Penawar yang bersekongkol</legend>
        <div className="segmented">
          {[0, 2, 3].map((k) => (
            <label key={k}>
              <input type="radio" name="colluders" checked={colluders === k} onChange={() => setColluders(k)} />
              <span>{k === 0 ? 'Tidak ada' : k}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="disguise">Cara menyamarkan</label>
        <select
          id="disguise"
          value={disguise}
          disabled={colluders === 0}
          onChange={(e) => setDisguise(e.target.value as Disguise)}
          aria-describedby="disguise-hint"
        >
          {DISGUISES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <span id="disguise-hint" className="hint">
          {DISGUISES.find((d) => d.id === disguise)?.detail}
        </span>
      </div>

      <label className="check">
        <input type="checkbox" checked={useHps} onChange={(e) => setUseHps(e.target.checked)} />
        <span>
          <strong>Sertakan daftar HPS</strong>
          <small>Mengurangi alarm palsu.</small>
        </span>
      </label>

      <div className="field">
        <label htmlFor="seed">Nomor paket (seed)</label>
        <div className="seed-row">
          <input id="seed" type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 1)} aria-describedby="seed-hint" />
          <button className="btn btn-sm" type="button" onClick={() => setSeed(randomSeed())}>
            Acak
          </button>
        </div>
        <span id="seed-hint" className="hint">
          Nomor sama, paket sama.
        </span>
      </div>

      <div className="lab-submit" data-more={moreBelow}>
        {moreBelow && (
          <button type="button" className="scroll-more" onClick={scrollFormDown} aria-label="Gulir ke pengaturan berikutnya" title="Lihat pengaturan lainnya">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 8l5 5 5-5" />
            </svg>
          </button>
        )}
        <button className="btn btn-primary" type="submit" disabled={reading !== null}>
          {reading !== null ? 'Sedang memeriksa' : 'Buat paket dan periksa'}
        </button>
      </div>
    </form>
  );

  let right;
  if (reading) right = <Queue items={reading} />;
  else if (done) {
    const coll = new Set(done.tender.colluders);
    const isTrue = (a: string, b: string) => coll.has(nameOf(done.result, a)) && coll.has(nameOf(done.result, b));
    const truePairs = done.result.pairs.map((p, rank) => ({ p, rank })).filter(({ p }) => isTrue(p.a, p.b));
    const caught = truePairs.filter(({ p }) => p.level !== 'rendah').length;
    const falseAlarms = done.result.pairs.filter((p) => !isTrue(p.a, p.b) && p.level !== 'rendah');

    const answer = (
      <section className="sheet answer no-print" aria-labelledby="kunci">
        <div className="panel-head" style={{ marginBottom: 0 }}>
          <h2 id="kunci">Kunci jawaban</h2>
          <div className="actions">
            <button className="btn btn-sm" type="button" onClick={downloadZip}>
              Unduh PDF paket ini
            </button>
            <button className="btn btn-sm btn-primary" type="button" onClick={() => setReveal((r) => !r)} aria-expanded={reveal}>
              {reveal ? 'Sembunyikan kunci jawaban' : 'Tampilkan kunci jawaban'}
            </button>
          </div>
        </div>
        {!reveal ? (
          <p className="hint" style={{ marginTop: 8 }}>
            Periksa dulu hasilnya di bawah. PDF paket ini juga bisa diunduh dan diunggah ulang di halaman Periksa.
          </p>
        ) : (
          <dl className="answer-grid">
            <div>
              <dt>Yang bersekongkol</dt>
              <dd>{done.tender.colluders.length ? done.tender.colluders.join(', ') : 'Tidak ada'}</dd>
            </div>
            <div>
              <dt>Cara menyamarkan</dt>
              <dd>{done.tender.colluders.length ? DISGUISES.find((d) => d.id === done.tender.options.disguise)?.label : 'Tidak berlaku'}</dd>
            </div>
            <div>
              <dt>Pasangan bersekongkol yang tertangkap</dt>
              <dd>
                {truePairs.length === 0
                  ? 'Tidak ada yang perlu ditangkap'
                  : `${caught} dari ${truePairs.length} (${truePairs.map(({ p, rank }) => `urutan ${rank + 1}, ${LEVEL_LABEL[p.level].toLowerCase()}`).join('; ')})`}
              </dd>
            </div>
            <div>
              <dt>Alarm palsu</dt>
              <dd>
                {falseAlarms.length === 0
                  ? 'Tidak ada'
                  : `${falseAlarms.length} pasangan jujur ditandai sedang atau tinggi: ${falseAlarms.map((p) => `${nameOf(done.result, p.a)} dan ${nameOf(done.result, p.b)}`).join('; ')}`}
              </dd>
            </div>
          </dl>
        )}
      </section>
    );

    right = (
      <Results
        result={done.result}
        packageName={done.tender.title}
        onReset={() => {
          setSeed(randomSeed());
          setDone(null);
        }}
        resetLabel="Buat paket baru"
        before={answer}
      />
    );
  } else
    right = (
      <div className="sheet lab-empty">
        <h2>Uji KEMBAR dengan kasus yang Anda tentukan</h2>
        <details className="more"><summary>Apa isi paket ujinya?</summary>
        <p>
          Paket berisi surat penawaran, metode pelaksanaan, dan tabel harga untuk tiap penawar, lengkap dengan metadata PDF. Penawar yang
          bersekongkol menyalin dari satu dokumen sumber, lalu menyamarkannya sesuai pilihan Anda.
        </p>
        <p>
          PDF benar-benar dibuat di peramban, lalu dibaca ulang dengan cara yang sama seperti berkas unggahan. Tidak ada jalan pintas.
        </p>
        <p>Semua nama perusahaan, orang, dan desa dirangkai acak dan fiktif.</p>
        </details>
      </div>
    );

  return (
    <div className="lab">
      {form}
      <div>{right}</div>
    </div>
  );
}
