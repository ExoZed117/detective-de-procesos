import { NavLink } from 'react-router-dom'

const ENLACES = [
  ['/', 'Inicio'],
  ['/juego', 'Juego'],
  ['/laboratorio', 'Laboratorio de IA'],
  ['/como-funciona', 'Cómo funciona'],
]

export default function Navbar() {
  return (
    <header className="navbar">
      <NavLink to="/" className="marca" aria-label="Detective de Procesos - inicio">
        <span className="marca-logo">🔍</span>
        <span>
          Detective<span className="verde">_de_</span>Procesos
        </span>
      </NavLink>
      <nav className="navbar-links">
        {ENLACES.map(([ruta, texto]) => (
          <NavLink key={ruta} to={ruta} end={ruta === '/'} className={({ isActive }) => (isActive ? 'activo' : '')}>
            {texto}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}
