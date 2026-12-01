import type { Garden } from '../../../../shared/types.ts';

const FLOWERS = ['🌷', '🌻', '🌼', '🌹', '🌸', '🌺'];
const ANIMALS = ['🦋', '🐞', '🐝', '🐦', '🐿️', '🦔', '🐰', '🐸', '🦆', '🐢'];

/** Le même rang donne toujours la même fleur ou le même animal : le jardin ne change pas d'un écran à l'autre. */
export const flowerAt = (index: number): string => FLOWERS[index % FLOWERS.length];
export const animalAt = (index: number): string => ANIMALS[index % ANIMALS.length];

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Rangs des derniers éléments (au plus `max`) parmi les `count` premiers : un vieux jardin tient toujours à l'écran. */
export const latest = (count: number, max: number): number[] => range(Math.max(0, count - max), count);

/** Fleurs des parties d'avant, fleurs poussées pendant cette partie, et nombre de pousses qui restent. */
export function gardenView({ flowers }: Garden, grown: number, total: number) {
  return { old: latest(flowers - grown, 12), fresh: range(flowers - grown, flowers), sprouts: Math.max(0, total - grown) };
}
