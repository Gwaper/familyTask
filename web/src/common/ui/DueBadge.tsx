import { daysSince, isDue, localDate } from '../../../../shared/due.ts';
import type { Lang, Task } from '../../../../shared/types.ts';
import { both, lastDoneText, ordered, t } from '../lib/i18n.ts';

/** Cloche d'une tâche hebdomadaire oubliée (rien sinon). Le texte « À faire » sert seulement aux lecteurs d'écran. */
export function DueBadge({ task }: { task: Task }) {
  if (!isDue(task, localDate())) return null;
  return <span className="due-badge" role="img" aria-label={both(t.due)} title={both(t.due)}>🔔</span>;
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
