import './lib/leaveGuard';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import './i18n';
import { initClarity } from './lib/clarity';
import './styles/fonts.css';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import './styles/style.css';
import './motion/experience-motion.css';
import './ui/theme/theme.css';
import './styles/winni.css';
import './styles/assestini.css';
import './styles/arabic.css';

// Initialize Microsoft Clarity once
initClarity();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);
