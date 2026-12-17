import type { PairResult, SignalId } from './types';
import calibrated from './weights.json';

export interface Weights {
  intercept: number;
  w: Record<SignalId, number>;
  trainedOn?: string;
}

export const WEIGHTS: Weights = calibrated as Weights;

export const SIGNAL_ORDER: SignalId[] = ['text', 'typo', 'price', 'meta'];

export function probability(f: Record<SignalId, number>, weights: Weights = WEIGHTS): number {
  let z = weights.intercept;
  for (const s of SIGNAL_ORDER) z += weights.w[s] * f[s];
  return 1 / (1 + Math.exp(-z));
}

export function level(p: number): PairResult['level'] {
  if (p >= 0.8) return 'tinggi';
  if (p >= 0.5) return 'sedang';
  return 'rendah';
}
