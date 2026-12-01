import { daysSince, isDue, localDate } from '../../shared/due.ts';
import type { Lang, Task } from '../../shared/types.ts';
import { lastDoneText, ordered, t } from './i18n.ts';

/** Pastille 🔔 « À faire » d'une tâche hebdomadaire oubliée (rien sinon). */
export function DueBadge({ task, lang = 'fr' }: { task: Task; lang?: Lang }) {
  return isDue(task, localDate()) ? <span className="due-badge">🔔 {ordered(t.due, lang).main}</span> : null;
}

/** « Faite il y a 5 jours », pour une tâche hebdomadaire seulement. */
export function LastDone({ task, lang = 'fr' }: { task: Task; lang?: Lang }) {
  if (task.frequency !== 'weekly') return null;
  return <span className="last-done">{ordered(lastDoneText(daysSince(task, localDate())), lang).main}</span>;
}

/** Nombre de tâches hebdomadaires à faire qui ne sont pas encore sur le tableau (rien s'il n'y en a pas). */
export function DueCount({ tasks }: { tasks: Task[] }) {
  const today = localDate();
  const count = tasks.filter((task) => !task.picked && isDue(task, today)).length;
  return count > 0 ? <span className="due-count" aria-hidden="true">{count}</span> : null;
}
