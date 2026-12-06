export interface ArticulationState {
  energy: number;
  mouthOpen: number;
  mouthWide: number;
}

export function computeSpeechArticulation(
  freqData: Uint8Array,
  clockSec: number,
  prev: ArticulationState,
  isSpeaking: boolean
): ArticulationState {
  if (!isSpeaking || freqData.length < 12) {
    return {
      energy: prev.energy * 0.75,
      mouthOpen: prev.mouthOpen * 0.7,
      mouthWide: prev.mouthWide * 0.75,
    };
  }

  let f1Sum = 0;
  for (let i = 1; i <= 4; i++) {
    f1Sum += freqData[i];
  }
  const f1 = f1Sum / (4 * 255);

  let f2Sum = 0;
  for (let i = 5; i <= 11; i++) {
    f2Sum += freqData[i];
  }
  const f2 = f2Sum / (7 * 255);

  const rawRms = f1 * 0.68 + f2 * 0.32;

  // Noise gate: cleanly close mouth during natural pauses between words
  let targetOpen = 0;
  if (rawRms > 0.055) {
    const normalized = Math.min(1, Math.pow((rawRms - 0.055) * 2.55, 0.82));
    // Natural syllable cadence modulation (~5-6 syllables/sec)
    const syllableMod = 0.72 + 0.28 * Math.sin(clockSec * 23.0);
    targetOpen = Math.min(1, normalized * syllableMod);
  }

  const targetWide = Math.max(-0.22, Math.min(0.35, (f2 - f1 * 0.65) * 1.1));
  const targetEnergy = Math.min(1, rawRms * 1.9);

  const openAlpha = targetOpen > prev.mouthOpen ? 0.48 : 0.32;
  const mouthOpen = prev.mouthOpen + (targetOpen - prev.mouthOpen) * openAlpha;
  const mouthWide = prev.mouthWide + (targetWide - prev.mouthWide) * 0.35;
  const energy = prev.energy + (targetEnergy - prev.energy) * 0.35;

  return { energy, mouthOpen, mouthWide };
}
