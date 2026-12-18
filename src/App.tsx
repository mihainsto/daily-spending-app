import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { Month } from './screens/Month';
import { Settings } from './screens/Settings';
import { Stats } from './screens/Stats';
import { Today } from './screens/Today';

function ScrollTop() {
  const { pathname } = useLocation();
  // Braces matter: scrollTo() returns a Promise in newer browsers, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <HashRouter>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/month" element={<Month />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TabBar />
    </HashRouter>
  );
}
