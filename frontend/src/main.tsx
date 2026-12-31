import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import '@fontsource/patrick-hand/400.css'
import '@fontsource/nanum-pen-script/400.css'
import '@fontsource/klee-one/japanese-400.css'
import '@fontsource/klee-one/latin-400.css'
import App from './App.tsx'
import './styles/chalkboard.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
