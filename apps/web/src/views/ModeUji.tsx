import { useState } from 'react';
import { DISGUISES, generateTender, type AnalysisResult, type Disguise, type InputFile, type SynthOptions, type SynthTender } from '@kembar/engine/core';
import type { QueueItem } from '../lib/pipeline';
import { download, nameOf } from '../lib/report';
import { LEVEL_LABEL } from '../lib/format';
import { Icon } from '../components/Logo';
import { Queue } from '../components/Queue';
import { Results } from '../components/Results';

interface Done {
  tender: SynthTender;
  files: InputFile[];
  plain: AnalysisResult;
  adjusted: AnalysisResult;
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
  const [failure, setFailure] = useState(false);

  async function go(options: SynthOptions, withHps = useHps) {
    setFailure(false);
    setReveal(false);
    setDone(null);
    setReading([]);
    setBidders(options.bidders);
    setColluders(options.colluders);
    setDisguise(options.disguise);
    setSeed(options.seed);
    setUseHps(withHps);
    window.scrollTo(0, 0);
    try {
      const tender = generateTender(options);
      const { makeFiles, run, compareHps } = await import('../lib/pipeline');
      const files = await makeFiles(tender);
      const { result } = await run(files, setReading);
      if (!result) throw new Error();
      const adjusted = compareHps(result, tender.hpsLines.join('\n'));
      setDone({ tender, files, plain: result, adjusted });
    } catch {
      setFailure(true);
    } finally {
      setReading(null);
    }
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
      className="sheet lab-form"
      onSubmit={(e) => {
        e.preventDefault();
        go({ bidders, colluders, disguise, seed });
      }}
    >
      <div>
        <h1>Atur simulasi sendiri</h1>
        <p className="hint" style={{ marginTop: 6 }}>
          Tentukan jumlah penawar dan cara mereka menyusun dokumen.
        </p>
      </div>

      <div className="field">
        <label htmlFor="n-bidders">Jumlah penawar <output>{bidders}</output></label>
        <input
          id="n-bidders"
          type="range"
          min={3}
          max={10}
          value={bidders}
          onChange={(e) => setBidders(Math.max(3, Math.min(10, Number(e.target.value) || 3)))}
          aria-describedby="n-bidders-hint"
        />
        <span id="n-bidders-hint" className="hint">
          {bidders} penawar menghasilkan {bidders * (bidders - 1) / 2} pasangan.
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
          {colluders ? DISGUISES.find((d) => d.id === disguise)?.detail : 'Semua penawar menyusun dokumen secara mandiri.'}
        </span>
      </div>

      <label className="check">
        <input type="checkbox" checked={useHps} onChange={(e) => setUseHps(e.target.checked)} />
        <span>
          <strong>Buka hasil dengan HPS</strong>
          <small>Anda bisa beralih setelah pemeriksaan.</small>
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

      <button className="btn btn-primary" type="submit">Buat paket dan periksa <Icon name="arrow"/></button>
    </form>
  );

  if (reading) return <Queue items={reading} />;
  if (done) {
    const result = useHps ? done.adjusted : done.plain;
    const flagged = (analysis: AnalysisResult) => analysis.pairs.filter(p => p.level !== 'rendah').length;
    const coll = new Set(done.tender.colluders);
    const isTrue = (a: string, b: string) => coll.has(nameOf(result, a)) && coll.has(nameOf(result, b));
    const truePairs = result.pairs.map((p, rank) => ({ p, rank })).filter(({ p }) => isTrue(p.a, p.b));
    const caught = truePairs.filter(({ p }) => p.level !== 'rendah').length;
    const falseAlarms = result.pairs.filter((p) => !isTrue(p.a, p.b) && p.level !== 'rendah');

    const answer = (
      <section className="sheet answer no-print" aria-labelledby="kunci">
        <div className="panel-head" style={{ marginBottom: 0 }}>
          <h2 id="kunci">Uji pengaruh HPS <small>· Paket {done.tender.options.seed}</small></h2>
          <div className="actions">
            <button className="btn btn-sm" type="button" onClick={downloadZip}>
              Unduh ZIP berisi PDF
            </button>
            <button className="btn btn-sm btn-primary" type="button" onClick={() => setReveal((r) => !r)} aria-expanded={reveal}>
              {reveal ? 'Sembunyikan kunci jawaban' : 'Tampilkan kunci jawaban'}
            </button>
          </div>
        </div>
        <div className="hps-compare">
          <div role="group" aria-label="Hasil yang ditampilkan">
            {([false, true] as const).map((on) => (
              <button key={String(on)} type="button" aria-pressed={useHps === on} onClick={() => setUseHps(on)}>
                {on ? 'Dengan HPS' : 'Tanpa HPS'}
                <strong>{flagged(on ? done.adjusted : done.plain)} <small>dari {result.pairs.length} pasangan</small></strong>
              </button>
            ))}
          </div>
          <p>Jumlah pasangan dengan indikasi sedang atau tinggi pada PDF yang sama. Pilih salah satu kondisi untuk melihat hasilnya.</p>
        </div>
        {reveal && (
          <dl className="answer-grid">
            <div>
              <dt>Penawar terkait dalam simulasi</dt>
              <dd>{done.tender.colluders.length ? done.tender.colluders.join(', ') : 'Tidak ada'}</dd>
            </div>
            <div>
              <dt>Cara menyamarkan</dt>
              <dd>{done.tender.colluders.length ? DISGUISES.find((d) => d.id === done.tender.options.disguise)?.label : 'Tidak berlaku'}</dd>
            </div>
            <div>
              <dt>Pasangan terdeteksi dengan benar</dt>
              <dd>
                {truePairs.length === 0
                  ? 'Tidak ada pasangan terkait'
                  : `${caught} dari ${truePairs.length} (${truePairs.map(({ p, rank }) => `urutan ${rank + 1}, ${LEVEL_LABEL[p.level].toLowerCase()}`).join('; ')})`}
              </dd>
            </div>
            <div>
              <dt>Alarm palsu</dt>
              <dd>
                {falseAlarms.length === 0 ? 'Tidak ada' : (
                  <details>
                    <summary>{falseAlarms.length} pasangan independen</summary>
                    <ul>{falseAlarms.map(p => <li key={p.a + p.b}>{nameOf(result, p.a)} dan {nameOf(result, p.b)}</li>)}</ul>
                  </details>
                )}
              </dd>
            </div>
          </dl>
        )}
      </section>
    );

    return (
      <Results
        condition={String(useHps)}
        result={result}
        packageName={done.tender.title + (useHps ? ' (uji dengan HPS)' : ' (uji tanpa HPS)')}
        onReset={() => {
          window.scrollTo(0, 0);
          setDone(null);
        }}
        resetLabel="Buat paket baru"
        before={answer}
      />
    );
  }

  const scenarios = [
    { title: 'Dokumen yang disalin', detail: 'Cari jejak yang bertahan setelah sebagian kalimat ditulis ulang.', colluders: 3, disguise: 'paraphrase', seed: 818 },
    { title: 'Diskon rata dari HPS', detail: 'Periksa mengapa penawar independen bisa terlihat saling terkait.', colluders: 0, disguise: 'none', seed: 38 },
    { title: 'Batas deteksi', detail: 'Uji dokumen yang harga, teks, dan metadatanya sudah diubah.', colluders: 2, disguise: 'full', seed: 7 },
  ] satisfies (Pick<SynthOptions, 'colluders' | 'disguise' | 'seed'> & { title: string; detail: string })[];

  return (
    <div className="lab">
      <section className="scenario-list">
        <h2>Pilih kasus uji</h2>
        <p>Setiap kasus membuat enam PDF fiktif di peramban. Bandingkan hasilnya dengan kunci jawaban setelah pemeriksaan.</p>
        {failure && <p className="error-box" role="alert">Paket gagal dibaca. Coba ulangi pemeriksaan.</p>}
        {scenarios.map(({ title, detail, ...options }, i) => (
          <button key={title} type="button" onClick={() => go({ ...options, bidders: 6 }, options.colluders > 0)}>
            <span>0{i + 1}</span>
            <span><strong>{title}</strong>{detail}</span>
            <Icon name="arrow" size={22}/>
          </button>
        ))}
        <details className="more"><summary>Bagaimana simulasi dibuat?</summary>
          <p>Setiap PDF memuat surat penawaran, metode pelaksanaan, tabel harga, dan metadata. KEMBAR membaca kembali PDF menggunakan proses yang sama seperti pemeriksaan dokumen Anda. Kedua kondisi HPS memakai hasil pembacaan berkas yang identik.</p>
        </details>
      </section>
      {form}
    </div>
  );
}
