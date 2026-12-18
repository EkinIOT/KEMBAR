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

export function PairDetail({ result, pair, uid }: { result: AnalysisResult; pair: PairResult; uid: string }) {
  const A = nameOf(result, pair.a);
  const B = nameOf(result, pair.b);
  const strongest = [...ORDER].sort((x, y) => WEIGHTS.w[y] * pair.features[y] - WEIGHTS.w[x] * pair.features[x])[0];
  const [tab, setTab] = useState<SignalId>(pair.features[strongest] > 0.05 ? strongest : 'text');
  const textA = result.docs.find((d) => d.id === pair.a)!.text;
  const textB = result.docs.find((d) => d.id === pair.b)!.text;
  const bidderA = result.bidders.find((b) => b.id === pair.a)!;
  const bidderB = result.bidders.find((b) => b.id === pair.b)!;

  const why: Record<SignalId, string> = {
    text: `${pair.text.passages.length} kutipan · ${pct(pair.features.text)} kemiripan`,
    typo: `${pair.typo.typos.length} salah ketik sama`,
    price: pair.price.bothFlatToHps ? 'Diskon rata dari HPS' : pair.price.matched < 4 ? 'Item tidak cukup' : `${pair.price.matched} item · ${num(pair.price.medianRatio, 3)}×`,
    meta: `${pair.meta.matches.length} kolom sama`,
  };

  return (
    <>
      <div className="detail-head">
        <div>
          <h2 id={uid + "-detail-judul"}>
            {A} <span style={{ fontWeight: 400 }}>dan</span> {B}
          </h2>
          <p className="verdict">{pair.level === 'rendah' ? 'Periksa kelengkapan data sebelum menarik kesimpulan.' : 'Periksa jejak di bawah dan klarifikasi sumber kesamaannya.'}</p>
        </div>
        <div className="score-box">
          <span className="level" data-level={pair.level}>{LEVEL_LABEL[pair.level]}</span>
          <p className="hint">Skor model {prob(pair.probability)}</p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Jenis bukti">
        {ORDER.map((s) => (
          <button
            key={s}
            id={`${uid}-tab-${s}`}
            role="tab"
            type="button"
            className="tab"
            aria-selected={tab === s}
            aria-controls={`${uid}-panel-${s}`}
            tabIndex={tab === s ? 0 : -1}
            onClick={() => setTab(s)}
            onKeyDown={(e) => {
              const i = ORDER.indexOf(s);
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                const next = ORDER[(i + (e.key === 'ArrowRight' ? 1 : ORDER.length - 1)) % ORDER.length];
                setTab(next);
                document.getElementById(`${uid}-tab-${next}`)?.focus();
              }
            }}
          >
            {SIGNAL_LABEL[s]}
            <span className="why">{why[s]}</span>
          </button>
        ))}
      </div>

      <div className="tabpanel" role="tabpanel" id={`${uid}-panel-${tab}`} aria-labelledby={`${uid}-tab-${tab}`}>
        {tab === 'text' && <TextCompare pair={pair} nameA={A} nameB={B} textA={textA} textB={textB} />}
        {tab === 'typo' && <TypoEvidenceView pair={pair} nameA={A} nameB={B} textA={textA} textB={textB} />}
        {tab === 'price' && <PriceEvidenceView pair={pair} nameA={A} nameB={B} />}
        {tab === 'meta' && <MetaEvidenceView pair={pair} a={bidderA} b={bidderB} />}
      </div>
      <details className="more"><summary>Cara membaca skor model</summary>
        <p>Regresi logistik menggabungkan empat skor. Nilai mulai 0,50 masuk tingkat sedang, dan mulai 0,80 masuk tingkat tinggi. Model dilatih pada simulasi. Skor tidak menentukan apakah persekongkolan terjadi.</p>
        <ul>{ORDER.map(s => <li key={s}>{SIGNAL_LABEL[s]} · {strength(pair.features[s])} ({num(pair.features[s], 2)})</li>)}</ul>
      </details>
    </>
  );
}
