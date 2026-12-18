import { useRef, useState } from 'react';
import { generateTender, type AnalysisResult, type InputFile } from '@kembar/engine/core';
import type { QueueItem, Rejected } from '../lib/pipeline';

// pdf.js dan pdf-lib cukup besar, jadi baru dimuat saat ada berkas yang dibaca.
const pipeline = () => import('../lib/pipeline');
import { FolderArt, Icon } from '../components/Logo';
import { Queue } from '../components/Queue';
import { Results } from '../components/Results';
import { Specimen } from '../components/Specimen';

type Stage = { kind: 'intake' } | { kind: 'reading'; items: QueueItem[] } | { kind: 'done'; result: AnalysisResult; items: QueueItem[] };

/** Paket contoh: enam penawar fiktif, tiga di antaranya menyalin dari satu berkas. */
export const SAMPLE = { bidders: 6, colluders: 3, disguise: 'paraphrase' as const, seed: 818 };

export function Periksa() {
  const [stage, setStage] = useState<Stage>({ kind: 'intake' });
  const [rejected, setRejected] = useState<Rejected[]>([]);
  const [fatal, setFatal] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [template, setTemplate] = useState<{ name: string; text: string } | null>(null);
  const [hps, setHps] = useState<{ name: string; text: string } | null>(null);
  const [pkgName, setPkgName] = useState('Paket tender');
  const guide = useRef<HTMLDialogElement>(null);
  const [readingExtra, setReadingExtra] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const templateInput = useRef<HTMLInputElement>(null);
  const hpsInput = useRef<HTMLInputElement>(null);

  async function start(inputs: InputFile[], name: string, options: { hpsText?: string; templateText?: string }) {
    setFatal(null);
    setPkgName(name);
    if (inputs.length === 0) {
      setStage({ kind: 'intake' });
      setFatal('Tidak ada berkas PDF atau DOCX yang bisa diperiksa.');
      return;
    }
    setStage({ kind: 'reading', items: [] });
    const { run } = await pipeline();
    const { result, items } = await run(inputs, (items) => setStage({ kind: 'reading', items }), options);
    if (!result) {
      setRejected(prev => [...prev, ...items.filter(i => i.status === 'gagal').map(i => ({
        name: i.path, reason: i.error ?? 'Berkas tidak bisa dibaca.',
      }))]);
      setStage({ kind: 'intake' });
      setFatal(
        'Butuh dokumen dari minimal dua penawar. Taruh berkas tiap penawar di folder berbeda, atau pilih satu berkas per penawar.',
      );
      return;
    }
    setStage({ kind: 'done', result, items });
  }

  async function prepare(task: () => Promise<void>) {
    setStage({ kind: 'reading', items: [] });
    window.scrollTo(0, 0);
    try {
      await task();
    } catch {
      setStage({ kind: 'intake' });
      setFatal('Paket gagal diproses. Periksa berkas dan coba lagi setelah halaman selesai dimuat.');
    }
  }

  async function onFiles(files: File[]) {
    const { collect } = await pipeline();
    const { inputs, rejected } = await collect(files);
    setRejected(rejected);
    const first = files[0];
    const name = first.webkitRelativePath?.split('/')[0] || (files.length === 1 ? first.name.replace(/\.zip$/i, '') : 'Paket tender');
    await start(inputs, name, { templateText: template?.text, hpsText: hps?.text });
  }

  async function onSample() {
    setRejected([]);
    const t = generateTender(SAMPLE);
    const files = await (await pipeline()).makeFiles(t);
    await start(files, `${t.title} (contoh fiktif)`, { hpsText: t.hpsLines.join('\n') });
  }

  async function readInto(f: File | undefined, set: (v: { name: string; text: string }) => void, what: string) {
    if (!f) return;
    setReadingExtra(true);
    setFatal(null);
    try {
      const { readTemplate } = await pipeline();
      const text = await readTemplate(f);
      if (!text.trim()) throw new Error();
      set({ name: f.name, text });
    } catch {
      setFatal(`${what} tidak bisa dibaca. Gunakan PDF atau DOCX yang berisi teks.`);
    } finally {
      setReadingExtra(false);
    }
  }

  if (stage.kind === 'reading') return <Queue items={stage.items} />;

  if (stage.kind === 'done')
    return (
      <Results
        result={stage.result}
        packageName={pkgName}
        onReset={() => {
          setStage({ kind: 'intake' });
          setRejected([]);
          setTemplate(null);
          setHps(null);
          window.scrollTo(0, 0);
        }}
        failed={stage.items.filter((i) => i.status === 'gagal')}
        rejected={rejected}
      />
    );

  return (
    <div className="intake">
      <section className="intro" aria-labelledby="judul">
        <h1 id="judul">Temukan <span>jejak kembar<svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 5Q108 -1 299 3L296 10Q165 7 0 14Z" fill="currentColor"/>
        </svg></span><br/>dalam satu tender.</h1>
        <p className="lead">Bandingkan dokumen penawaran untuk menemukan kesamaan teks, salah ketik, pola harga, dan metadata.</p>
      </section>
      <Specimen />
      <section className="sheet drop" aria-labelledby="unggah">
        <div className="intake-head">
          <h2 id="unggah">Periksa paket tender</h2>
          <button type="button" className="help" onClick={() => guide.current?.showModal()}><Icon name="help" size={16}/> Panduan</button>
        </div>
        <dialog ref={guide} aria-labelledby="panduan">
          <div className="intake-head">
            <h2 id="panduan">Menyiapkan berkas</h2>
            <button type="button" className="theme-toggle" aria-label="Tutup panduan" onClick={() => guide.current?.close()}><Icon name="close"/></button>
          </div>
          <ol>
            <li>Pilih dokumen dari minimal dua penawar dalam satu tender. Gunakan PDF atau DOCX berisi teks. Untuk PDF pindai tanpa teks, hanya metadata yang terbaca.</li>
            <li>Untuk satu berkas per penawar, beri nama berkas sesuai nama penawar dan pilih semuanya sekaligus.</li>
            <li>Untuk banyak berkas, buat satu subfolder per penawar. Pilih folder induk atau ZIP berisi subfolder tersebut. Nama folder terdekat dengan berkas menjadi nama penawar.</li>
            <li>Jika ada, masukkan dokumen pemilihan dan daftar Harga Perkiraan Sendiri (HPS) sebelum memilih penawaran.</li>
          </ol>
        </dialog>
        <div
          className="dropzone"
          data-over={over}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const files = Array.from(e.dataTransfer.files);
            if (!readingExtra && files.length) prepare(() => onFiles(files));
          }}
        >
          <FolderArt />
          <h3>{over ? 'Lepaskan untuk memeriksa' : 'Seret dokumen ke sini'}</h3>
          <p className="hint">PDF, DOCX, atau ZIP · Maks. 80 MB per berkas</p>
          <div className="dropzone-actions">
            <button className="btn btn-primary" type="button" disabled={readingExtra} onClick={() => fileInput.current?.click()}>
              <Icon name="file"/> Pilih berkas
            </button>
            <button className="btn" type="button" disabled={readingExtra} onClick={() => folderInput.current?.click()}>
              <Icon name="folder"/> Pilih folder
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".pdf,.docx,.zip"
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) prepare(() => onFiles(files));
            }}
          />
          <input
            ref={folderInput}
            type="file"
            hidden
            {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) prepare(() => onFiles(files));
            }}
          />
        </div>

        {fatal && (
          <div className="error-box" role="alert">
            {fatal}
          </div>
        )}
        {rejected.length > 0 && (
          <div className="error-box" role="alert">
            <strong>{rejected.length} berkas dilewati</strong>
            <ul>
              {rejected.map((r) => (
                <li key={r.name}>
                  {r.name}: {r.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        <details className="template-row">
          <summary><Icon name="settings"/> Data pembanding <span>{readingExtra ? 'Membaca…' : hps || template ? [hps, template].filter(Boolean).length + ' berkas' : '(opsional)'}</span><Icon name="down"/></summary>
          <span className="hint">
            Tambahkan format baku dan daftar Harga Perkiraan Sendiri (HPS) sebelum memilih penawaran. KEMBAR akan mengabaikan teks baku dan pola diskon rata dari HPS.
          </span>
          {(
            [
              ['dokumen pemilihan', template, setTemplate, templateInput],
              ['daftar HPS', hps, setHps, hpsInput],
            ] as const
          ).map(([label, val, set, ref]) => (
            <div className="chosen" key={label}>
              <button className="btn btn-sm" type="button" disabled={readingExtra} onClick={() => { if (ref.current) { ref.current.value = ''; ref.current.click(); } }}>
                {val ? `Ganti ${label}` : `Tambah ${label}`}
              </button>
              {val && (
                <>
                  <span>{val.name}</span>
                  <button className="btn btn-sm btn-quiet" type="button" onClick={() => set(null)} aria-label={`Hapus ${label}`}>
                    Hapus
                  </button>
                </>
              )}
            </div>
          ))}
          <input ref={templateInput} type="file" accept=".pdf,.docx" hidden onChange={(e) => readInto(e.target.files?.[0], setTemplate, 'Dokumen pemilihan')} />
          <input ref={hpsInput} type="file" accept=".pdf,.docx" hidden onChange={(e) => readInto(e.target.files?.[0], setHps, 'Daftar HPS')} />
        </details>

        <div className="or-sample">
          <span>atau coba tanpa berkas</span>
          <button className="btn sample-action" type="button" disabled={readingExtra} onClick={() => prepare(onSample)}>
            <Icon name="play"/> Periksa paket contoh <Icon name="arrow"/>
          </button>
          <p className="hint">6 penawar fiktif · 15 pasangan · HPS disertakan</p>
        </div>
      </section>
    </div>
  );
}
