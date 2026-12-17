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

/** Ringkasan pendek dari bukti: satu poin per jejak, supaya bisa dipindai sekilas. */
function verdict(p: PairResult): { items: string[]; note: string } {
  const items: string[] = [];
  const words = p.text.passages.reduce((s, x) => s + x.words, 0);
  if (p.features.text >= 0.15 && p.text.passages.length) items.push(`${p.text.passages.length} bagian kalimat sama (${num(words)} kata)`);
  if (p.typo.typos.length) items.push(`${p.typo.typos.length} salah ketik sama`);
  if (p.features.price >= 0.3 && Number.isFinite(p.price.medianRatio))
    items.push(
      p.price.identical >= p.price.matched * 0.8
        ? `Harga identik di ${p.price.identical} item`
        : `Harga selalu ${num(p.price.medianRatio, 3)}× di ${p.price.matched} item`,
    );
  const meta = p.meta.matches.filter((m) => m.weight >= 0.3).map((m) => m.field.toLowerCase());
  if (meta.length) items.push(`Metadata sama: ${meta.join(', ')}`);
  const note =
    items.length === 0
      ? 'Tidak ada jejak bersama yang berarti.'
      : p.level === 'tinggi'
        ? 'Beberapa bukti saling menguatkan. Layak diklarifikasi.'
        : p.level === 'sedang'
          ? 'Bisa jadi wajar, cek buktinya dulu.'
          : 'Jejaknya lemah.';
  return { items, note };
}

export function PairDetail({ result, pair }: { result: AnalysisResult; pair: PairResult }) {
  const v = verdict(pair);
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
    text: `${pct(pair.features.text)} kalimat mirip`,
    typo: `${pair.typo.typos.length} salah ketik sama`,
    price: !Number.isFinite(pair.price.spread) ? 'tabel tidak cocok' : pair.features.price >= 0.3 ? 'polanya rata' : 'polanya menyebar',
    meta: `${pair.meta.matches.length} kolom sama`,
  };

  return (
    <>
      <div className="detail-head">
        <div>
          <h2 id="detail-judul">
            {A} <span style={{ fontWeight: 400 }}>dan</span> {B}
          </h2>
          <p className="verdict">{v.note}</p>
          {v.items.length > 0 && (
            <ul className="traces">
              {v.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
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
      <details className="more"><summary>Cara peluang dihitung</summary><p className="hint">
        Peluang dihitung dengan regresi logistik dari empat skor ini. Bobotnya dikalibrasi pada paket uji yang kunci jawabannya
        diketahui. Lihat halaman Cara kerja.
      </p></details>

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
