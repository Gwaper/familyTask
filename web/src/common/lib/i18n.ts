import type { Lang, Universe } from '../../../../shared/types.ts';

/** Tous les textes de l'interface, en français et en espagnol. */
export interface Bilingual {
  fr: string;
  es: string;
}

/** Nom de chaque langue, écrit dans cette langue (sous le dé de la langue). */
export const LANG_NAMES: Record<Lang, string> = { fr: 'Français', es: 'Español' };

export const t = {
  appName: { fr: 'Tâches de la famille', es: 'Tareas de la familia' },
  todo: { fr: 'À faire', es: 'Por hacer' },
  done: { fr: 'Fini !', es: '¡Terminado!' },
  whoDidIt: { fr: "Qui l'a fait ?", es: '¿Quién lo hizo?' },
  manage: { fr: 'Gérer', es: 'Gestionar' },
  back: { fr: 'Retour au tableau', es: 'Volver al tablero' },
  tasks: { fr: 'Tâches', es: 'Tareas' },
  members: { fr: 'Membres', es: 'Miembros' },
  addTask: { fr: 'Ajouter une tâche', es: 'Añadir una tarea' },
  addMember: { fr: 'Ajouter un membre', es: 'Añadir un miembro' },
  edit: { fr: 'Modifier', es: 'Editar' },
  remove: { fr: 'Supprimer', es: 'Eliminar' },
  newTask: { fr: 'Nouvelle tâche', es: 'Nueva tarea' },
  newMember: { fr: 'Nouveau membre', es: 'Nuevo miembro' },
  preview: { fr: 'Aperçu', es: 'Vista previa' },
  save: { fr: 'Enregistrer', es: 'Guardar' },
  cancel: { fr: 'Annuler', es: 'Cancelar' },
  nameFr: { fr: 'Nom en français', es: 'Nombre en francés' },
  nameEs: { fr: 'Nom en espagnol (facultatif)', es: 'Nombre en español (opcional)' },
  firstName: { fr: 'Prénom', es: 'Nombre' },
  color: { fr: 'Couleur', es: 'Color' },
  picture: { fr: 'Image', es: 'Imagen' },
  familyCode: { fr: 'Code de la famille', es: 'Código de la familia' },
  enter: { fr: 'Entrer', es: 'Entrar' },
  wrongCode: { fr: 'Ce n’est pas le bon code, réessayez.', es: 'No es el código correcto, inténtelo de nuevo.' },
  frequency: { fr: 'Quand ?', es: '¿Cuándo?' },
  daily: { fr: 'Tous les jours', es: 'Todos los días' },
  weekly: { fr: 'Une fois par semaine', es: 'Una vez por semana' },
  once: { fr: 'De temps en temps', es: 'De vez en cuando' },
  sameAs: { fr: 'Même personne que', es: 'La misma persona que' },
  noLink: { fr: 'Aucune tâche', es: 'Ninguna tarea' },
  role: { fr: 'Adulte ou enfant', es: 'Adulto o niño' },
  adult: { fr: 'Adulte', es: 'Adulto' },
  child: { fr: 'Enfant', es: 'Niño' },
  crew: { fr: 'Qui peut la faire ?', es: '¿Quién puede hacerla?' },
  crewAdult: { fr: 'Un adulte', es: 'Un adulto' },
  crewChildAdult: { fr: 'Un enfant et un adulte', es: 'Un niño y un adulto' },
  crewChild: { fr: 'Un enfant seul', es: 'Un niño solo' },
  draw: { fr: 'Tirer au sort les tâches', es: 'Sortear las tareas' },
  chooseFamily: { fr: 'On fait quoi aujourd’hui ?', es: '¿Qué hacemos hoy?' },
  chooseParents: { fr: 'Quelles tâches tirer au sort ?', es: '¿Qué tareas sorteamos?' },
  stillOnBoard: { fr: 'Encore à faire', es: 'Todavía por hacer' },
  stillOnBoardHint: {
    fr: 'Si vous ne les choisissez pas, elles restent à la même personne.',
    es: 'Si no las elegís, se quedan con la misma persona.',
  },
  otherTasks: { fr: 'Autres tâches', es: 'Otras tareas' },
  alreadyDone: { fr: 'Déjà faites', es: 'Ya hechas' },
  removeFromBoard: { fr: 'Retirer du tableau', es: 'Quitar del tablero' },
  needTask: { fr: 'Touchez les tâches à faire.', es: 'Tocad las tareas que vais a hacer.' },
  noChildTask: {
    fr: 'Sans tâche avec un enfant, il n’y aura ni univers ni fête.',
    es: 'Sin una tarea con un niño, no habrá mundo ni fiesta.',
  },
  offline: { fr: 'L’app n’est plus connectée. Elle réessaie toute seule…', es: 'La app no está conectada. Lo vuelve a intentar sola…' },
  offlineHelp: {
    fr: 'Sur ordinateur, vérifiez que la fenêtre de l’app est toujours ouverte.',
    es: 'En el ordenador, comprobad que la ventana de la app sigue abierta.',
  },
  needAdult: { fr: 'Ajoutez d’abord un adulte dans ⚙️.', es: 'Añadid primero un adulto en ⚙️.' },
  rollDice: { fr: 'Lancer les dés', es: 'Tirar los dados' },
  drawNow: { fr: 'Tirer au sort', es: 'Sortear' },
  newDraw: { fr: 'Nouveau tirage', es: 'Nuevo sorteo' },
  startHere: { fr: 'Choisir les tâches', es: 'Elegir las tareas' },
  parents: { fr: 'Parents', es: 'Padres' },
  parentsSession: { fr: 'Session parents', es: 'Sesión de padres' },
  familyMode: { fr: 'Mode famille', es: 'Modo familia' },
  noAdult: { fr: 'Sans adulte', es: 'Sin adulto' },
  due: { fr: 'À faire', es: 'Pendiente' },
  lastDone: { fr: 'Faite la dernière fois le', es: 'Hecha por última vez el' },
  listen: { fr: 'Écouter', es: 'Escuchar' },
  resetDay: { fr: 'Remettre à zéro', es: 'Reiniciar' },
  confirmReset: {
    fr: 'Proposer de nouveau les tâches quotidiennes déjà finies ?',
    es: '¿Volver a proponer las tareas diarias ya terminadas?',
  },
  confirmDeleteTask: { fr: 'Supprimer cette tâche ?', es: '¿Eliminar esta tarea?' },
  confirmDeleteMember: {
    fr: 'Supprimer ce membre ? Il sera retiré de ses tâches.',
    es: '¿Eliminar a este miembro? Se quitará de sus tareas.',
  },
  ok: { fr: 'OK', es: 'OK' },
  tapDie: { fr: 'Touchez le dé !', es: '¡Tocad el dado!' },
  highFive: { fr: 'Tope-là !', es: '¡Choca esos cinco!' },
  surprises: { fr: 'Surprises du coffre', es: 'Sorpresas del cofre' },
  addSurprise: { fr: 'Ajouter une surprise', es: 'Añadir una sorpresa' },
  newSurprise: { fr: 'Nouvelle surprise (2 ou 3 minutes)', es: 'Nueva sorpresa (2 o 3 minutos)' },
  confirmDeleteSurprise: { fr: 'Supprimer cette surprise ?', es: '¿Eliminar esta sorpresa?' },
  funDie: { fr: 'Lancer le dé rigolo', es: 'Tirar el dado divertido' },
  funAgain: { fr: 'Revoir le défi', es: 'Ver otra vez el reto' },
  bravoStopped: { fr: 'Bravo ! On continuera une autre fois.', es: '¡Bravo! Seguiremos otro día.' },
  stopHere: { fr: 'On s’arrête là', es: 'Lo dejamos aquí' },
  confirmStop: {
    fr: 'On arrête la partie ? Les tâches qui restent sont gardées.',
    es: '¿Paramos la partida? Las tareas que quedan se guardan.',
  },
  letsGo: { fr: "C'est parti !", es: '¡Vamos!' },
} satisfies Record<string, Bilingual>;

/**
 * Titre principal dans la langue prioritaire de la partie, l'autre langue en secondaire
 * (secondaire vide s'il manque ou est identique ; sans espagnol, le français reste principal).
 */
export function ordered({ fr, es }: Bilingual, lang: Lang): { main: string; sub: string } {
  const [main, sub] = lang === 'es' && es ? [es, fr] : [fr, es];
  return { main, sub: sub && sub !== main ? sub : '' };
}

/** Textes de chaque univers : son nom, l'annonce après le tirage, et le bravo de la fin. */
export const UNIVERSE_TEXTS: Record<Universe, { name: Bilingual; start: Bilingual; end: Bilingual }> = {
  cats: {
    name: { fr: 'Pastis et Mantequilla rentrent à la maison', es: 'Pastis y Mantequilla vuelven a casa' },
    start: { fr: 'Aidons Pastis et Mantequilla à rentrer à la maison !', es: '¡Ayudemos a Pastis y Mantequilla a volver a casa!' },
    end: {
      fr: 'Bravo la famille ! Pastis et Mantequilla sont à la maison !',
      es: '¡Bravo, familia! ¡Pastis y Mantequilla ya están en casa!',
    },
  },
  garden: {
    name: { fr: 'Le jardin de la famille', es: 'El jardín de la familia' },
    start: { fr: 'Faisons pousser des fleurs dans notre jardin !', es: '¡Hagamos crecer flores en nuestro jardín!' },
    end: {
      fr: 'Bravo la famille ! Un nouvel animal arrive dans le jardin !',
      es: '¡Bravo, familia! ¡Llega un nuevo animal al jardín!',
    },
  },
  chest: {
    name: { fr: 'Le coffre à surprise', es: 'El cofre sorpresa' },
    start: { fr: 'Ouvrons tous les cadenas du coffre !', es: '¡Abramos todos los candados del cofre!' },
    end: { fr: 'Bravo la famille ! Le coffre est ouvert !', es: '¡Bravo, familia! ¡El cofre está abierto!' },
  },
  highfive: {
    name: { fr: 'Tope-là !', es: '¡Choca esos cinco!' },
    start: { fr: 'Une tâche finie, un tope-là !', es: '¡Tarea terminada, choca esos cinco!' },
    end: { fr: 'Bravo la famille ! Tapez-vous tous dans les mains !', es: '¡Bravo, familia! ¡Chocad todos las manos!' },
  },
};

/** « Faite il y a 5 jours » ; `days` vaut null si aucune date n'est connue. */
export function lastDoneText(days: number | null): Bilingual {
  if (days === null) return { fr: 'Aucune date notée', es: 'Sin fecha anotada' };
  if (days === 0) return { fr: 'Faite aujourd’hui', es: 'Hecha hoy' };
  if (days === 1) return { fr: 'Faite hier', es: 'Hecha ayer' };
  return { fr: `Faite il y a ${days} jours`, es: `Hecha hace ${days} días` };
}

/** Appelle un enfant à lancer son dé. */
export const yourTurn = (name: string): Bilingual => ({ fr: `${name}, à toi !`, es: `¡${name}, te toca!` });

/** « texte FR / texte ES », ou seulement le français si l'espagnol est vide ou identique. */
export const both = ({ fr, es }: Bilingual): string => (es && es !== fr ? `${fr} / ${es}` : fr);
