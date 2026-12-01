import { oldestFirst } from '../../../../shared/due.ts';
import type { Board, Member, Task } from '../../../../shared/types.ts';

export type ChooserGroup = 'onBoard' | 'weekly' | 'others' | 'done';

/**
 * Tâches à choisir, dans l'ordre d'affichage : restées sur le tableau, hebdomadaires (la plus ancienne d'abord),
 * autres, déjà faites.
 */
export function chooserGroups(tasks: Task[], today: string): [ChooserGroup, Task[]][] {
  const groupOf = (task: Task): ChooserGroup => {
    if (task.done) return 'done';
    if (task.picked) return 'onBoard';
    return task.frequency === 'weekly' ? 'weekly' : 'others';
  };
  const order: ChooserGroup[] = ['onBoard', 'weekly', 'others', 'done'];
  return order
    .map((group): [ChooserGroup, Task[]] => {
      const list = tasks.filter((task) => groupOf(task) === group);
      return [group, group === 'weekly' ? oldestFirst(list, today) : list];
    })
    .filter(([, list]) => list.length > 0);
}

/** Tâches du tableau par adulte, puis celles qu'aucun adulte n'a (restées d'une partie en famille). */
export function tasksByAdult({ members, tasks }: Pick<Board, 'members' | 'tasks'>) {
  const picked = tasks.filter((task) => task.picked);
  const adults = members.filter((m) => m.role === 'adult');
  const isFor = (task: Task, member: Member) => task.memberIds.includes(member.id);
  return {
    adults: adults.map((member) => ({ member, tasks: picked.filter((task) => isFor(task, member)) })),
    unassigned: picked.filter((task) => !adults.some((member) => isFor(task, member))),
  };
}
