import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { env } from './lib/variables/env';
import LabelDesignerPage from './pages/label-designer';
import DocsPage from './pages/docs';

function App() {
  useEffect(() => {
    if (env.VITE_USE_MOCK_API !== 'true') {
      registerSW({ immediate: true });
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LabelDesignerPage />} />
        <Route path="/print-layout-designer" element={<LabelDesignerPage />} />
        <Route path="/label-designer" element={<Navigate to="/print-layout-designer" replace />} />
        <Route path="/docs" element={<DocsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;
