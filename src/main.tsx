import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import './styles.css';
import { ChristmasPixelStudio } from './ChristmasPixelStudio';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChristmasPixelStudio />
  </StrictMode>,
);
