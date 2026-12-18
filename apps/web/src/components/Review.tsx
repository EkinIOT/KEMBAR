import type { PairResult } from '@kembar/engine/core';
import { num } from '../lib/format';
import type { ReviewNote } from '../lib/report';

/** Pertanyaan hanya merujuk pada jejak yang memang bisa dilihat pemeriksa. */
function questions(pair: PairResult) {
  const prompts: string[] = [];
  const typo = pair.typo.typos[0];
  if (typo) prompts.push(`Dari mana asal penulisan “${typo.word}” pada dokumen ini? Apakah ada naskah acuan yang bisa ditunjukkan?`);
  if (pair.features.text >= .3 && pair.text.passages.length)
    prompts.push('Apakah bagian yang disorot berasal dari spesifikasi teknis atau contoh dokumen lain? Mohon sertakan sumbernya.');
  if (pair.features.price >= .3 && !pair.price.bothFlatToHps)
    prompts.push(`Bagaimana harga satuan untuk ${pair.price.matched} item yang cocok dihitung? Mohon tunjukkan dasar harga dan rincian diskonnya.`);
  const meta = pair.meta.matches.find(m => m.weight >= .3);
  if (meta) prompts.push(`Bagaimana proses pembuatan berkas ini, khususnya terkait kesamaan pada kolom “${meta.field}”?`);
  return prompts;
}

export function Review({ pair, value, onChange }: {
  pair: PairResult;
  value?: ReviewNote;
  onChange: (note: ReviewNote) => void;
}) {
  const prompts = questions(pair);
  const note = value ?? { text: '', checked: false };
  return (
    <details className="review">
      <summary>Catatan klarifikasi {note.checked && '· Sudah ditinjau'}</summary>
      {prompts.length > 0 && <>
        <p>Contoh pertanyaan untuk masing-masing penawar</p>
        <ul>{prompts.map(q => <li key={q}>{q}</li>)}</ul>
      </>}
      <label>
        <b>Catatan pemeriksa</b>
        <textarea rows={3} maxLength={2000} value={note.text}
          placeholder="Catat sumber pembanding, penjelasan penawar, atau tindak lanjut."
          onChange={e => onChange({ ...note, text: e.target.value })}/>
      </label>
      <label className="check">
        <input type="checkbox" checked={note.checked} onChange={e => onChange({ ...note, checked: e.target.checked })}/>
        Pasangan sudah ditinjau
      </label>
      <p className="hint">{num(note.text.length)} / 2.000 karakter · Catatan masuk ke laporan JSON. Unduh sebelum mengganti paket atau memuat ulang halaman.</p>
    </details>
  );
}
