import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { DIAS_ALERTAS, totalAlertas } from './alertas.js';
import MenuUsuario from './auth/MenuUsuario.jsx';
import s from './Encabezado.module.css';

// Encabezado blanco comun de la portada y la administracion: logo y "Plataforma" a la izquierda; en el centro lo que pase
// la pantalla (el buscador de la portada); a la derecha su boton, la campana de alertas (solo administradores) y la cuenta.
export default function Encabezado({ usuario, centro, accion, alertas }) {
  const pendientes = totalAlertas(alertas);
  return (
    <header className={s.encabezado}>
      <Link to="/" className={s.marca}>
        <img className={s.logo} src={`${import.meta.env.BASE_URL}aed-logo.png`} alt="AED" />
        <span className={s.divisor} aria-hidden="true" />
        <span className={s.producto}>Plataforma</span>
      </Link>
      <div className={s.centro}>{centro}</div>
      {accion}
      {usuario?.esAdmin && (
        <Link
          to="/admin/auditoria"
          className={s.campana}
          aria-label={pendientes ? `${pendientes} alertas de seguridad en los últimos ${DIAS_ALERTAS} días` : 'Alertas de seguridad'}
          title={pendientes ? `${pendientes} alertas de seguridad en los últimos ${DIAS_ALERTAS} días` : `Sin alertas de seguridad en los últimos ${DIAS_ALERTAS} días`}
        >
          <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
          {pendientes > 0 && <span className={s.punto} aria-hidden="true" />}
        </Link>
      )}
      {usuario && <MenuUsuario usuario={usuario} />}
    </header>
  );
}

// Boton secundario del encabezado ("Administración", "Ir a las aplicaciones").
export function AccionEncabezado({ to, children }) {
  return (
    <Link to={to} className={s.accion}>
      {children}
    </Link>
  );
}
