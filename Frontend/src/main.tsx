import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import './styles/viewport-sections.css'
import App from './app/App.tsx'

import { printConsoleGreeting } from './app/features/undocumented/console'
printConsoleGreeting();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
