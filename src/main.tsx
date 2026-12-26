import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/source-sans-3'
import './styles.css'
import App from './App'
import { applyTheme, getTheme } from './lib/theme'

applyTheme(getTheme())
history.scrollRestoration = 'manual'

createRoot(document.getElementById('root')!).render(<App />)
