import { useState } from 'react';
import { WEIGHTS, type AnalysisResult, type PairResult, type SignalId } from '@kembar/engine/core';
import { LEVEL_LABEL, num, pct, prob, SIGNAL_LABEL } from '../lib/format';
import { nameOf } from '../lib/report';
import { TextCompare } from './evidence/TextCompare';
import { TypoEvidenceView } from './evidence/TypoEvidence';
import { PriceEvidenceView } from './evidence/PriceEvidence';
import { MetaEvidenceView } from './evidence/MetaEvidence';

const ORDER: SignalId[] = ['text', 'typo', 'price', 'meta'];

function strength(f: number) {
  if (f >= 0.6) return 'Kuat';
  if (f >= 0.3) return 'Sedang';
  if (f > 0.05) return 'Lemah';
  return 'Tidak ada';
}

/** Kalimat ringkasan yang ditulis dari bukti, agar pemeriksa tahu apa yang ditemukan sebelum membuka tab. */
function verdict(p: PairResult, A: string, B: string): string {
  const parts: string[] = [];
  const words = p.text.passages.reduce((s, x) => s + x.words, 0);
  if (p.features.text >= 0.15 && p.text.passages.length)
    parts.push(`${p.text.passages.length} bagian kalimat identik di luar template (${num(words)} kata)`);
  if (p.typo.typos.length) parts.push(`${p.typo.typos.length} salah ketik yang sama`);
  if (p.features.price >= 0.3 && Number.isFinite(p.price.medianRatio)) {
    parts.push(
      p.price.identical >= p.price.matched * 0.8
        ? `harga identik di ${p.price.identical} item`
        : `harga ${A} hampir selalu ${num(p.price.medianRatio, 3)} kali harga ${B} di ${p.price.matched} item`,
    );
  }
  if (p.meta.matches.some((m) => m.weight >= 0.3)) parts.push(`metadata yang sama (${p.meta.matches.filter((m) => m.weight >= 0.3).map((m) => m.field.toLowerCase()).join(', ')})`);

  if (parts.length === 0) return 'Tidak ada jejak bersama yang berarti. Kemiripan yang terlihat setara dengan dua penawar yang menyusun dokumen sendiri-sendiri.';
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')}, dan ${parts[parts.length - 1]}`;
  const head = parts.length === 1 ? 'Satu jenis jejak ditemukan: ' : `${['', '', 'Dua', 'Tiga', 'Empat'][parts.length]} jenis jejak ditemukan: `;
  const tail =
    p.level === 'tinggi'
      ? ' Beberapa bukti saling menguatkan. Layak diklarifikasi kepada kedua penawar.'
      : p.level === 'sedang'
        ? ' Satu bukti saja bisa punya penjelasan wajar, misalnya sama-sama memakai diskon rata dari HPS. Periksa buktinya sebelum menyimpulkan.'
        : '';
  return head + list + '.' + tail;
}

export function PairDetail({ result, pair }: { result: AnalysisResult; pair: PairResult }) {
  const A = nameOf(result, pair.a);
  const B = nameOf(result, pair.b);
  const strongest = [...ORDER].sort((x, y) => WEIGHTS.w[y] * pair.features[y] - WEIGHTS.w[x] * pair.features[x])[0];
  const [tab, setTab] = useState<SignalId>(pair.features[strongest] > 0.05 ? strongest : 'text');
  const textA = result.docs.find((d) => d.id === pair.a)!.text;
  const textB = result.docs.find((d) => d.id === pair.b)!.text;
  const bidderA = result.bidders.find((b) => b.id === pair.a)!;
  const bidderB = result.bidders.find((b) => b.id === pair.b)!;

  const counts: Record<SignalId, number> = {
    text: pair.text.passages.length,
    typo: pair.typo.typos.length,
    price: pair.price.matched,
    meta: pair.meta.matches.length,
  };

  const why: Record<SignalId, string> = {
    text: `${pct(pair.features.text)} shingle lima kata sama`,
    typo: `${pair.typo.typos.length} typo kembar`,
    price: Number.isFinite(pair.price.spread) ? `simpangan rasio ${pct(pair.price.spread, 1)}` : 'tabel harga tidak cocok',
    meta: `${pair.meta.matches.length} kolom sama`,
  };

  return (
    <>
      <div className="detail-head">
        <div>
          <h2 id="detail-judul">
            {A} <span style={{ fontWeight: 400 }}>dan</span> {B}
          </h2>
          <p className="verdict">{verdict(pair, A, B)}</p>
        </div>
        <div className="score-box">
          <span className="big">{prob(pair.probability)}</span>
          <span className="level" data-level={pair.level}>
            {LEVEL_LABEL[pair.level]}
          </span>
        </div>
      </div>

      <dl className="contrib" aria-label="Kekuatan tiap jenis bukti">
        {ORDER.map((s) => (
          <div key={s} data-strong={pair.features[s] >= 0.3}>
            <dt>{SIGNAL_LABEL[s]}</dt>
            <dd>
              {strength(pair.features[s])}
              <span className="why">{why[s]}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="hint">
        Peluang dihitung dengan regresi logistik dari empat skor ini. Bobotnya dikalibrasi pada paket uji yang kunci jawabannya
        diketahui. Lihat halaman Cara kerja.
      </p>

      <div className="tabs" role="tablist" aria-label="Jenis bukti">
        {ORDER.map((s) => (
          <button
            key={s}
            id={`tab-${s}`}
            role="tab"
            type="button"
            className="tab"
            aria-selected={tab === s}
            aria-controls={`panel-${s}`}
            tabIndex={tab === s ? 0 : -1}
            onClick={() => setTab(s)}
            onKeyDown={(e) => {
              const i = ORDER.indexOf(s);
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                const next = ORDER[(i + (e.key === 'ArrowRight' ? 1 : ORDER.length - 1)) % ORDER.length];
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }
            }}
          >
            {SIGNAL_LABEL[s]}
            <span className="count">{counts[s]}</span>
          </button>
        ))}
      </div>

      <div className="tabpanel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'text' && <TextCompare pair={pair} nameA={A} nameB={B} textA={textA} textB={textB} />}
        {tab === 'typo' && <TypoEvidenceView pair={pair} nameA={A} nameB={B} textA={textA} textB={textB} />}
        {tab === 'price' && <PriceEvidenceView pair={pair} nameA={A} nameB={B} />}
        {tab === 'meta' && <MetaEvidenceView pair={pair} a={bidderA} b={bidderB} />}
      </div>
    </>
  );
}
