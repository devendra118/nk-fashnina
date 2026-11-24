import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/Auth'
import { ShopProvider } from './context/Shop'
import { hydrateProducts } from './lib/hydrate'
import './index.css'
// VITE_HASH_ROUTER=1 only for static previews that can't serve SPA routes; Netlify uses normal URLs.
const Router = import.meta.env.VITE_HASH_ROUTER === '1' ? HashRouter : BrowserRouter
hydrateProducts().finally(() => ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Router><AuthProvider><ShopProvider><App /></ShopProvider></AuthProvider></Router></React.StrictMode>))
