import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { installSocketWatch } from './utils/socketWatch';

// Antes de que Playroom abra su conexión (se abre en un efecto de App).
installSocketWatch();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
