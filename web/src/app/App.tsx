import { Login } from './Login.tsx';
import { Manage } from '../features/manage/Manage.tsx';
import { Parents } from '../features/parents/Parents.tsx';
import { Ritual } from '../features/ritual/Ritual.tsx';
import { isManagePath } from './routes.ts';
import { useBoard } from '../common/lib/useBoard.ts';

export function App() {
  const { board, locked, refresh, mutate, setPaused } = useBoard();
  if (locked) return <Login onSuccess={refresh} />;
  if (!board) return <div className="loading" aria-hidden="true">🧺</div>;
  if (isManagePath(location.pathname)) return <Manage board={board} mutate={mutate} />;
  return board.mode === 'parents'
    ? <Parents board={board} mutate={mutate} />
    : <Ritual board={board} mutate={mutate} setPaused={setPaused} />;
}
