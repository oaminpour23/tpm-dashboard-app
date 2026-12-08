import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBanner } from './components/ErrorBanner';
import { Header } from './components/Header';
import { Skeleton } from './components/Skeleton';
import { PROGRAM, type StandardTab } from './config/program';
import { useSheets } from './data/useSheets';
import { Health } from './pages/Health';
import { Home } from './pages/Home';
import type { PageProps } from './pages/props';
import { Risks } from './pages/Risks';
import { Roadmap } from './pages/Roadmap';
import { tabsFor } from './pages/tabs';

const STANDARD_PAGES: Record<StandardTab, (props: PageProps) => React.ReactNode> = { home: Home, health: Health, roadmap: Roadmap, risks: Risks };

export default function App() {
  const { payload, error, refreshing, refresh } = useSheets();
  const program = PROGRAM;
  return (
    <div className="app">
      <Header program={program} payload={payload} refreshing={refreshing} onRefresh={refresh} />
      {error && <ErrorBanner message={error} hasData={payload !== null} />}
      {payload ? (
        <main>
          <Routes>
            {tabsFor(program).map((t) => {
              const Page = STANDARD_PAGES[t.id as StandardTab];
              return Page && <Route key={t.path} path={t.path} element={<Page payload={payload} program={program} />} />;
            })}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      ) : !error && <Skeleton />}
    </div>
  );
}
