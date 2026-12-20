import React from 'react'
import ReactDOM from 'react-dom/client'
import AuthGate from './AuthGate'
import QrMenu from './QrMenu'
import './styles.css'
import './advanced.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {window.location.pathname === '/menu' ? <QrMenu /> : <AuthGate />}
  </React.StrictMode>,
)
