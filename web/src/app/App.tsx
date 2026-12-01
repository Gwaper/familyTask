import { t } from '../common/lib/i18n.ts';
import { Login } from './Login.tsx';
import { Manage } from '../features/manage/Manage.tsx';
import { Parents } from '../features/parents/Parents.tsx';
import { Ritual } from '../features/ritual/Ritual.tsx';
import { isManagePath } from './routes.ts';
import { useBoard } from '../common/lib/useBoard.ts';

/** Prévient que le serveur ne répond plus : sinon, les dés ou les tâches semblent ne rien faire. */
function Offline() {
  return (
    <div className="offline" role="alert">
      <strong>📡 {t.offline.fr}</strong>
      <span>{t.offline.es}</span>
      <small>{t.offlineHelp.fr} · {t.offlineHelp.es}</small>
    </div>
  );
}

export function App() {
  const { board, locked, offline, refresh, mutate, setPaused } = useBoard();

  const renderPage = () => {
    if (locked) return <Login onSuccess={refresh} />;
    if (!board) return <div className="loading" aria-hidden="true">🧺</div>;
    if (isManagePath(location.pathname)) return <Manage board={board} mutate={mutate} />;
    return board.mode === 'parents'
      ? <Parents board={board} mutate={mutate} />
      : <Ritual board={board} mutate={mutate} setPaused={setPaused} />;
  };

  return (
    <>
      {renderPage()}
      {offline && <Offline />}
    </>
  );
}
