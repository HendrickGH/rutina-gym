import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import'./index.css';

registerSW({
  immediate: true,
});

const isTestRoute =
  typeof window !== 'undefined' &&
  window.location.pathname.replace(/\/+$/,'') === '/test';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App mockMode={isTestRoute} />
  </StrictMode>
);
