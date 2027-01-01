import type { CustomCharacterConfig } from './customCharacter';

/**
 * Legacy portrait registry cleared so all UI surfaces render 100% matching
 * flat-vector jointed ragdoll characters directly via CustomCharacterSvg.
 */
export function getMatchedOutfitImage(_look?: CustomCharacterConfig | null): string | null {
  return null;
}
