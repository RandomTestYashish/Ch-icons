import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/great-vibes/latin-400.css';
import './styles/christmas-tokens.css';
import './styles/christmas-layout.css';
import './styles/christmas-animations.css';
import { ChristmasExperience } from './components/ChristmasExperience';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChristmasExperience />
  </StrictMode>,
);
