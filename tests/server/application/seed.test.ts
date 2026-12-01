import { describe, expect, it } from 'vitest';
import { memoryStore } from '../../helpers.ts';

describe('seed', () => {
  it('crée 2 parents et 2 tâches récurrentes sans attribution', () => {
    const { members, tasks } = memoryStore().getBoard();
    expect(members.map((m) => m.name)).toEqual(['Papa', 'Maman']);
    expect(tasks.map((t) => [t.nameFr, t.nameEs, t.frequency, t.done, t.memberIds])).toEqual([
      ['Ranger les jouets', 'Recoger los juguetes', 'daily', false, []],
      ['Ranger les livres', 'Recoger los libros', 'daily', false, []],
    ]);
  });
});
