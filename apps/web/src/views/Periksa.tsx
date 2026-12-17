import { useRef, useState } from 'react';
import { generateTender, type AnalysisResult, type InputFile } from '@kembar/engine/core';
import type { QueueItem, Rejected } from '../lib/pipeline';

// pdf.js dan pdf-lib cukup besar, jadi baru dimuat saat ada berkas yang dibaca.
const pipeline = () => import('../lib/pipeline');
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
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const templateInput = useRef<HTMLInputElement>(null);
  const hpsInput = useRef<HTMLInputElement>(null);

  async function start(inputs: InputFile[], name: string, extra: { hpsText?: string } = {}) {
    setFatal(null);
    setPkgName(name);
    if (inputs.length === 0) {
      setFatal('Tidak ada berkas PDF atau DOCX yang bisa diperiksa.');
      return;
    }
    setStage({ kind: 'reading', items: [] });
    const { run } = await pipeline();
    const { result, items } = await run(inputs, (items) => setStage({ kind: 'reading', items }), {
      templateText: template?.text,
      hpsText: extra.hpsText ?? hps?.text,
    });
    if (!result) {
      setStage({ kind: 'intake' });
      setFatal(
        'Butuh dokumen dari minimal dua penawar. Taruh berkas tiap penawar di folder berbeda, atau unggah satu berkas per penawar.',
      );
      return;
    }
    setStage({ kind: 'done', result, items });
  }

  async function onFiles(list: FileList | File[] | null) {
    if (!list || list.length === 0) return;
    const files = [...list];
    const { collect } = await pipeline();
    const { inputs, rejected } = await collect(files);
    setRejected(rejected);
    const first = files[0] as File & { webkitRelativePath?: string };
    const name = first.webkitRelativePath?.split('/')[0] || (files.length === 1 ? first.name.replace(/\.zip$/i, '') : 'Paket tender');
    await start(inputs, name);
  }

  async function onSample() {
    setRejected([]);
    const t = generateTender(SAMPLE);
    const files = await (await pipeline()).makeFiles(t);
    await start(files, `${t.title} (contoh fiktif)`, { hpsText: t.hpsLines.join('\n') });
  }

  async function readInto(f: File | undefined, set: (v: { name: string; text: string }) => void, what: string) {
    if (!f) return;
    try {
      const { readTemplate } = await pipeline();
      set({ name: f.name, text: await readTemplate(f) });
    } catch {
      setFatal(`${what} tidak bisa dibaca. Gunakan PDF atau DOCX yang berisi teks.`);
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
        }}
        failed={stage.items.filter((i) => i.status === 'gagal')}
        rejected={rejected}
      />
    );

  return (
    <div className="intake">
      <section aria-labelledby="judul">
        <h1 id="judul">Periksa apakah dokumen penawaran dibuat dari berkas yang sama.</h1>
        <p className="lead">
          KEMBAR membandingkan setiap pasangan penawar dalam satu paket tender dan menunjukkan jejak yang sama: kalimat, salah
          ketik, pola harga, dan metadata berkas. Pokja dan auditor tinggal memeriksa buktinya.
        </p>
        <Specimen />
        <dl className="signals">
          <div>
            <dt>Kalimat sama</dt>
            <dd>Paragraf identik di luar teks template pokja, ditandai berdampingan.</dd>
          </div>
          <div>
            <dt>Salah ketik sama</dt>
            <dd>Typo yang sama persis di dua dokumen dan tidak ada di dokumen penawar lain.</dd>
          </div>
          <div>
            <dt>Pola harga</dt>
            <dd>Harga satu penawar selalu sekian kali harga penawar lain di hampir semua item.</dd>
          </div>
          <div>
            <dt>Metadata</dt>
            <dd>Nama pembuat, aplikasi, waktu dibuat, dan riwayat penyimpanan Word yang sama.</dd>
          </div>
        </dl>
      </section>

      <section className="sheet drop" aria-labelledby="unggah">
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
            onFiles(e.dataTransfer.files);
          }}
        >
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
            <rect x="9" y="6" width="26" height="34" rx="2" fill="#fff" stroke="#1C2128" strokeWidth="2" />
            <rect x="21" y="16" width="26" height="34" rx="2" fill="#fff" stroke="#1C2128" strokeWidth="2" />
            <rect x="22" y="17" width="12" height="22" fill="#FFE24A" />
            <path d="M26 25h16M26 31h16M26 37h11" stroke="#1C2128" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <h2 id="unggah">Seret dokumen penawaran ke sini</h2>
          <p className="hint">PDF, DOCX, atau ZIP unduhan SPSE. Bisa satu folder berisi folder per penawar.</p>
          <div className="dropzone-actions">
            <button className="btn btn-primary" type="button" onClick={() => fileInput.current?.click()}>
              Pilih berkas
            </button>
            <button className="btn" type="button" onClick={() => folderInput.current?.click()}>
              Pilih folder
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".pdf,.docx,.zip"
            hidden
            onChange={(e) => onFiles(e.target.files)}
          />
          <input
            ref={folderInput}
            type="file"
            hidden
            {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
            onChange={(e) => onFiles(e.target.files)}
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

        <ul className="drop-rules">
          <li>Berkas dalam satu folder dihitung sebagai satu penawar. Berkas lepas dihitung satu penawar per berkas.</li>
          <li>Berkas tidak dikirim ke server mana pun. Menutup tab akan menghapus semuanya.</li>
          <li>PDF hasil pindai tanpa teks hanya bisa diperiksa metadatanya.</li>
        </ul>

        <div className="template-row">
          <span style={{ fontWeight: 700 }}>Data pembanding dari pokja (opsional)</span>
          <span className="hint">
            Dokumen pemilihan: kalimatnya tidak dihitung sebagai kemiripan. Daftar HPS per item: penawar yang hanya memberi diskon rata
            dari HPS tidak dianggap berbagi pola harga, sehingga alarm palsu berkurang.
          </span>
          {(
            [
              ['dokumen pemilihan', template, setTemplate, templateInput],
              ['daftar HPS', hps, setHps, hpsInput],
            ] as const
          ).map(([label, val, set, ref]) => (
            <div className="chosen" key={label}>
              <button className="btn btn-sm" type="button" onClick={() => ref.current?.click()}>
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
        </div>

        <div className="or-sample">
          <span>Belum punya berkas? Coba dengan enam penawaran fiktif beserta HPS-nya.</span>
          <button className="btn" type="button" onClick={onSample}>
            Periksa paket contoh
          </button>
        </div>
      </section>
    </div>
  );
}
