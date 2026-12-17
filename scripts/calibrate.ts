/**
 * Kalibrasi bobot dan benchmark KEMBAR.
 *
 * 1. Membuat paket tender sintetis untuk tiap teknik penyamaran (seed latih).
 * 2. Menghitung empat fitur untuk setiap pasangan penawar.
 * 3. Melatih regresi logistik (gradient descent, L2) untuk bobot fitur.
 * 4. Menguji di paket baru (seed uji, tidak pernah dilihat saat latih) dan
 *    melaporkan recall serta false positive per teknik penyamaran.
 *
 * Jalankan: npm run calibrate
 */
import { writeFileSync } from 'node:fs';
import { analyze, DISGUISES, generateTender, tenderToBidders, type Disguise, type Weights } from '../packages/engine/src';
import { SIGNAL_ORDER } from '../packages/engine/src/score';
import { Rng } from '../packages/engine/src/synth/rng';

type Row = { x: number[]; y: number; disguise: Disguise | 'clean' };

const neutral: Weights = { intercept: 0, w: { text: 0, typo: 0, price: 0, meta: 0 } };

function dataset(seedBase: number, perDisguise: number, withHps = false): Row[] {
  const rows: Row[] = [];
  const rng = new Rng(seedBase);
  const plans: { disguise: Disguise; colluders: number; tag: Row['disguise'] }[] = [];
  for (const d of DISGUISES) for (let i = 0; i < perDisguise; i++) plans.push({ disguise: d.id, colluders: rng.chance(0.3) ? 3 : 2, tag: d.id });
  for (let i = 0; i < perDisguise; i++) plans.push({ disguise: 'none', colluders: 0, tag: 'clean' });

  for (const plan of plans) {
    const t = generateTender({ bidders: rng.int(4, 8), colluders: plan.colluders, disguise: plan.disguise, seed: rng.int(1, 2 ** 31) });
    const res = analyze(tenderToBidders(t), { weights: neutral, hpsText: withHps ? t.hpsLines.join('\n') : undefined });
    const name = new Map(res.bidders.map((b) => [b.id, b.name]));
    const coll = new Set(t.colluders);
    for (const p of res.pairs) {
      const y = coll.has(name.get(p.a)!) && coll.has(name.get(p.b)!) ? 1 : 0;
      rows.push({ x: SIGNAL_ORDER.map((s) => p.features[s]), y, disguise: plan.tag });
    }
  }
  return rows;
}

function fit(rows: Row[]): Weights {
  const d = SIGNAL_ORDER.length;
  const w = new Array(d).fill(0);
  let b = 0;
  const pos = rows.filter((r) => r.y === 1).length;
  const neg = rows.length - pos;
  const wPos = rows.length / (2 * pos);
  const wNeg = rows.length / (2 * neg);
  const lr = 0.5;
  const l2 = 0.001;
  for (let epoch = 0; epoch < 4000; epoch++) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (const r of rows) {
      const z = b + r.x.reduce((s, xi, i) => s + xi * w[i], 0);
      const p = 1 / (1 + Math.exp(-z));
      const cw = r.y ? wPos : wNeg;
      const g = (p - r.y) * cw;
      for (let i = 0; i < d; i++) gw[i] += g * r.x[i];
      gb += g;
    }
    for (let i = 0; i < d; i++) w[i] -= lr * (gw[i] / rows.length + l2 * w[i]);
    b -= lr * (gb / rows.length);
  }
  const round = (x: number) => Math.round(x * 1000) / 1000;
  return {
    intercept: round(b),
    w: Object.fromEntries(SIGNAL_ORDER.map((s, i) => [s, round(w[i])])) as Weights['w'],
    trainedOn: `${rows.length} pasangan dari paket sintetis, seed latih 20261217`,
  };
}

function predict(wt: Weights, x: number[]) {
  const z = wt.intercept + SIGNAL_ORDER.reduce((s, k, i) => s + wt.w[k] * x[i], 0);
  return 1 / (1 + Math.exp(-z));
}

function auc(rows: Row[], wt: Weights) {
  const scored = rows.map((r) => ({ s: predict(wt, r.x), y: r.y })).sort((a, b) => a.s - b.s);
  let rank = 0;
  let sumPos = 0;
  let nPos = 0;
  for (const r of scored) {
    rank++;
    if (r.y) {
      sumPos += rank;
      nPos++;
    }
  }
  const nNeg = scored.length - nPos;
  return (sumPos - (nPos * (nPos + 1)) / 2) / (nPos * nNeg);
}

const t0 = Date.now();
const train = dataset(20261217, 40);
const weights = fit(train);
const test = dataset(99173, 30);
const testHps = dataset(99173, 30, true);

const rate = (rows: Row[], y: 0 | 1, thr: number) => {
  const xs = rows.filter((r) => r.y === y);
  return xs.length ? xs.filter((r) => predict(weights, r.x) >= thr).length / xs.length : null;
};

const perTechnique = [...DISGUISES.map((d) => d.id), 'clean' as const].map((id) => {
  const rows = test.filter((r) => r.disguise === id);
  const rowsHps = testHps.filter((r) => r.disguise === id);
  const pos = rows.filter((r) => r.y === 1);
  const neg = rows.filter((r) => r.y === 0);
  const tp = pos.filter((r) => predict(weights, r.x) >= 0.5).length;
  const fp = neg.filter((r) => predict(weights, r.x) >= 0.5).length;
  const tpHigh = pos.filter((r) => predict(weights, r.x) >= 0.8).length;
  const fpHigh = neg.filter((r) => predict(weights, r.x) >= 0.8).length;
  const meanFeat = (rs: Row[]) => SIGNAL_ORDER.map((_, i) => (rs.length ? rs.reduce((s, r) => s + r.x[i], 0) / rs.length : 0));
  return {
    id,
    label: id === 'clean' ? 'Paket tanpa persekongkolan' : DISGUISES.find((d) => d.id === id)!.label,
    collusionPairs: pos.length,
    independentPairs: neg.length,
    recall: pos.length ? tp / pos.length : null,
    falsePositiveRate: neg.length ? fp / neg.length : 0,
    recallHigh: pos.length ? tpHigh / pos.length : null,
    falsePositiveRateHigh: neg.length ? fpHigh / neg.length : 0,
    withHps: {
      recall: rate(rowsHps, 1, 0.5),
      falsePositiveRate: rate(rowsHps, 0, 0.5) ?? 0,
      recallHigh: rate(rowsHps, 1, 0.8),
      falsePositiveRateHigh: rate(rowsHps, 0, 0.8) ?? 0,
    },
    meanFeaturesCollusion: meanFeat(pos),
    meanFeaturesIndependent: meanFeat(neg),
  };
});

const allPos = test.filter((r) => r.y === 1);
const allNeg = test.filter((r) => r.y === 0);
const benchmark = {
  generatedAt: new Date().toISOString(),
  threshold: 0.5,
  signals: SIGNAL_ORDER,
  weights,
  train: { pairs: train.length, collusionPairs: train.filter((r) => r.y).length },
  test: {
    pairs: test.length,
    collusionPairs: allPos.length,
    recall: allPos.filter((r) => predict(weights, r.x) >= 0.5).length / allPos.length,
    falsePositiveRate: allNeg.filter((r) => predict(weights, r.x) >= 0.5).length / allNeg.length,
    recallHigh: allPos.filter((r) => predict(weights, r.x) >= 0.8).length / allPos.length,
    falsePositiveRateHigh: allNeg.filter((r) => predict(weights, r.x) >= 0.8).length / allNeg.length,
    independentPairs: allNeg.length,
    auc: auc(test, weights),
  },
  testWithHps: {
    recall: rate(testHps, 1, 0.5),
    falsePositiveRate: rate(testHps, 0, 0.5),
    recallHigh: rate(testHps, 1, 0.8),
    falsePositiveRateHigh: rate(testHps, 0, 0.8),
    auc: auc(testHps, weights),
  },
  perTechnique,
};

writeFileSync('packages/engine/src/weights.json', JSON.stringify(weights, null, 2) + '\n');
writeFileSync('packages/engine/src/benchmark.json', JSON.stringify(benchmark, null, 2) + '\n');
console.log(JSON.stringify({ weights, test: benchmark.test, hps: benchmark.testWithHps, perTechnique: perTechnique.map((p) => [p.id, p.recall, p.falsePositiveRate, p.recallHigh, p.falsePositiveRateHigh]) }, null, 1));
console.log(`selesai dalam ${((Date.now() - t0) / 1000).toFixed(1)} detik`);
