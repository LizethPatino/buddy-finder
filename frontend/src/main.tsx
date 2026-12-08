
/**
 * Entry point of the Buddy Finder frontend.
 * Initialises React and browser-based routing.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import './index.css';
import App from './App.tsx';
import ClickSpark from './components/reactbits/ClickSpark';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      {/* Small teal sparks wherever you click (off when reduced motion is on) */}
      <ClickSpark sparkColor="#287c78" sparkCount={8} sparkRadius={22}>
        <App />
      </ClickSpark>
    </BrowserRouter>
  </StrictMode>,
);
