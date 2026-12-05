import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applyTheme, getThemeChoice } from './theme'
import { watchScrolling } from './scrollbars'

// index.html already set the theme before paint; this keeps it correct if that script did not run
applyTheme(getThemeChoice())

// Show scrollbars only while the user is scrolling
watchScrolling()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
