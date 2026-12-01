import { withChild } from './session.ts';
import type { Task } from './types.ts';

/** Défi rigolo : une façon de faire la tâche (voix, bruit, petit rôle), sans étape en plus et sans courir. */
export interface Challenge {
  emoji: string;
  fr: string;
  es: string;
}

/** Comparaison des noms de tâches, sans tenir compte de la casse ni des espaces autour. */
export const normalizeName = (name: string): string => name.trim().normalize('NFC').toLocaleLowerCase('fr');

const ROBOT_VOICE: Challenge = { emoji: '🤖', fr: 'On parle comme un robot !', es: '¡A hablar como un robot!' };
const MOUSE_VOICE: Challenge = {
  emoji: '🐭', fr: 'On parle avec une toute petite voix de souris !', es: '¡A hablar con vocecita de ratón!',
};
const WHISPER: Challenge = { emoji: '🤫', fr: 'On chuchote !', es: '¡A susurrar!' };
const HERO_VOICE: Challenge = { emoji: '🦸', fr: 'On prend une voix de super-héros !', es: '¡A hablar con voz de superhéroe!' };

/** Tâches sans défis à elles (nouvelle tâche, ou tâche renommée). */
const DEFAULT_CHALLENGES: Challenge[] = [
  ROBOT_VOICE, WHISPER, { emoji: '🎤', fr: 'On chante !', es: '¡A cantar!' }, HERO_VOICE,
];

/** Quatre défis par tâche avec un enfant, retrouvés par son nom français. */
export const TASK_CHALLENGES: Record<string, Challenge[]> = {
  'Ranger les jouets': [
    { emoji: '🤖', fr: 'On bouge comme un robot !', es: '¡A moverse como un robot!' },
    { emoji: '🐿️', fr: 'On fait l’écureuil qui cache ses noisettes !', es: '¡A hacer de ardilla que esconde sus avellanas!' },
    { emoji: '👋', fr: 'On dit « bonne nuit » aux jouets !', es: '¡A dar las buenas noches a los juguetes!' },
    { emoji: '🤫', fr: 'On chuchote pour ne pas réveiller les jouets !', es: '¡A susurrar para no despertar a los juguetes!' },
  ],
  'Ranger les livres': [
    { emoji: '🦉', fr: 'On fait « hou hou » comme un hibou !', es: '¡A hacer «uh, uh» como un búho!' },
    { emoji: '💎', fr: 'On range les livres comme des trésors !', es: '¡A guardar los libros como si fueran tesoros!' },
    MOUSE_VOICE,
    { emoji: '🤫', fr: 'On chuchote comme à la bibliothèque !', es: '¡A susurrar como en la biblioteca!' },
  ],
  'Ranger le lave-vaisselle': [
    ROBOT_VOICE,
    { emoji: '🧑‍🍳', fr: 'On présente les objets comme un grand chef !', es: '¡A presentar las cosas como un gran chef!' },
    { emoji: '🎤', fr: 'On chante le nom des objets !', es: '¡A cantar el nombre de las cosas!' },
    { emoji: '👑', fr: 'On parle comme un roi ou une reine !', es: '¡A hablar como un rey o una reina!' },
  ],
  'Eau et nourriture Pastis et Mantequilla': [
    WHISPER,
    { emoji: '🐱', fr: 'On dit de tout petits « miaou » !', es: '¡A decir «miau» muy bajito!' },
    { emoji: '🛎️', fr: 'On joue au restaurant pour chats !', es: '¡A jugar al restaurante para gatos!' },
    MOUSE_VOICE,
  ],
  'Sortir les poubelles': [
    { emoji: '🚛', fr: 'On fait le bruit du camion-poubelle !', es: '¡A hacer el ruido del camión de la basura!' },
    { emoji: '🕵️', fr: 'On chuchote comme des agents secrets !', es: '¡A susurrar como agentes secretos!' },
    { emoji: '🤢', fr: 'On dit « pouah ! » avec une grimace !', es: '¡A decir «¡puaj!» con una mueca!' },
    HERO_VOICE,
  ],
  'Lancer / étendre une lessive': [
    { emoji: '🌀', fr: 'On fait le bruit de la machine !', es: '¡A hacer el ruido de la lavadora!' },
    { emoji: '🎙️', fr: 'On commente comme un match !', es: '¡A comentarlo como un partido!' },
    { emoji: '🧦', fr: 'On dit bonjour aux chaussettes !', es: '¡A saludar a los calcetines!' },
    { emoji: '🎤', fr: 'On chante comme à l’opéra !', es: '¡A cantar como en la ópera!' },
  ],
  'Nettoyer le robot aspirateur': [
    ROBOT_VOICE,
    { emoji: '🩺', fr: 'On joue au docteur des robots !', es: '¡A jugar a los médicos de robots!' },
    { emoji: '🔎', fr: 'On joue au détective des miettes !', es: '¡A jugar a los detectives de migas!' },
    { emoji: '🎤', fr: 'On chante merci au robot !', es: '¡A cantarle «gracias» al robot!' },
  ],
  'Changer les draps': [
    { emoji: '👻', fr: 'On fait un tout petit « houuu » !', es: '¡A hacer un «uuuh» muy bajito!' },
    { emoji: '💨', fr: 'On fait le bruit du vent !', es: '¡A hacer el ruido del viento!' },
    { emoji: '🐻', fr: 'On bâille comme un ours !', es: '¡A bostezar como un oso!' },
    { emoji: '🤫', fr: 'On chuchote comme si le lit dormait !', es: '¡A susurrar como si la cama durmiera!' },
  ],
  'Changer les serviettes': [
    { emoji: '🌊', fr: 'On fait le bruit des vagues !', es: '¡A hacer el ruido de las olas!' },
    { emoji: '🦆', fr: 'On fait « coin coin » comme un canard !', es: '¡A hacer «cua, cua» como un pato!' },
    { emoji: '🐟', fr: 'On fait le poisson qui fait des bulles !', es: '¡A hacer de pez que echa burbujas!' },
    { emoji: '🎩', fr: 'On dit « abracadabra » à chaque serviette !', es: '¡A decir «abracadabra» con cada toalla!' },
  ],
};

const byName = new Map(Object.entries(TASK_CHALLENGES).map(([name, list]) => [normalizeName(name), list]));

export const challengesFor = (task: Pick<Task, 'nameFr'>): Challenge[] =>
  byName.get(normalizeName(task.nameFr)) ?? DEFAULT_CHALLENGES;

/** Tâche de la partie qui reçoit le dé rigolo : une seule, au hasard parmi celles avec un enfant. */
export function pickFunTask(tasks: Task[], ids: number[], random: () => number = Math.random): number | null {
  const eligible = tasks.filter((task) => ids.includes(task.id) && withChild(task));
  return eligible[Math.floor(random() * eligible.length)]?.id ?? null;
}

/**
 * Tire un élément de `all` (non vide) parmi ceux qui ne sont pas encore sortis. Quand tous sont sortis, on
 * recommence, sans redonner tout de suite le dernier (sauf s'il est seul). `used` : éléments sortis, dans l'ordre.
 */
export function nextItem(all: number[], used: number[], random: () => number = Math.random) {
  const pick = (list: number[]) => list[Math.floor(random() * list.length)];
  const fresh = all.filter((i) => !used.includes(i));
  if (fresh.length > 0) {
    const item = pick(fresh);
    return { item, used: [...used, item] };
  }
  const others = all.filter((i) => i !== used[used.length - 1]);
  const item = pick(others.length > 0 ? others : all);
  return { item, used: [item] };
}

/** Tire le rang d'un défi parmi `count` (voir `nextItem`). */
export function nextChallenge(used: number[], count: number, random: () => number = Math.random) {
  const next = nextItem(Array.from({ length: count }, (_, i) => i), used, random);
  return { challenge: next.item, used: next.used };
}
