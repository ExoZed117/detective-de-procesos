// Rutas de la aplicación. Usamos HashRouter para que funcione igual en
// Vercel y en GitHub Pages (sin configurar redirecciones del servidor).
import { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Inicio from './pages/Inicio.jsx'
import Juego from './pages/Juego.jsx'
import Laboratorio from './pages/Laboratorio.jsx'
import ComoFunciona from './pages/ComoFunciona.jsx'

/** Al cambiar de página, vuelve arriba (si no, se queda a media pantalla). */
function ScrollArriba() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ScrollArriba />
      <Navbar />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/juego" element={<Juego />} />
        <Route path="/laboratorio" element={<Laboratorio />} />
        <Route path="/como-funciona" element={<ComoFunciona />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="pie">
        EduSO · Hackathon «Enseñando las Bases de las Computadoras con IA» · Tecnologías Emergentes II · 100 % frontend, sin servidores ni APIs
      </footer>
    </HashRouter>
  )
}
