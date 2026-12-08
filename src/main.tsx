import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles.css'
import App from './App.tsx'
import { PROGRAM } from './config/program'
import { themeVars } from './lib/contrast'

for (const [name, value] of Object.entries(themeVars(PROGRAM.theme))) document.documentElement.style.setProperty(name, value)
document.title = PROGRAM.program.name

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
