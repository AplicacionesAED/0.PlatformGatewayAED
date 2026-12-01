// Alertas de seguridad de los ultimos 7 dias (posibles robos de sesion, cuentas bloqueadas y correos con varios fallos). Van en
// una tarjeta arriba de la auditoria y en la campana del encabezado, para que no se pierdan entre los registros.
import { DIAS_ALERTAS, totalAlertas } from '../alertas.js';
import { formatoFecha } from './useCarga.js';
import s from './Admin.module.css';

export { DIAS_ALERTAS, totalAlertas, useAlertas } from '../alertas.js';

// Dia de hace N dias en hora de Colombia (AAAA-MM-DD), para el filtro "desde".
const haceDias = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });

// `onFiltrar({ accion, usuario })` pone los filtros de la auditoria (desde hace 7 dias). Cada cifra filtra el registro.
export default function AlertasSeguridad({ alertas, onFiltrar }) {
  const desde = haceDias(DIAS_ALERTAS);
  const n = totalAlertas(alertas);
  const cifras = [
    ['login.bloqueado', 'Cuentas bloqueadas', alertas?.bloqueos, '5 contraseñas malas seguidas: la cuenta queda bloqueada 15 minutos.'],
    ['login.fallido', 'Correos con fallos repetidos', alertas?.repetidos.length, '3 o más inicios fallidos con el mismo correo.'],
    ['sesion.reuso', 'Posibles robos de sesión', alertas?.sesionReuso, 'Se reusó un token de sesión ya cambiado: se cerraron todas las sesiones de esa persona.'],
  ];

  return (
    <section className={`${s.tarjeta} ${s.tarjetaPanel}`} aria-label={`Seguridad de los últimos ${DIAS_ALERTAS} días`}>
      <div className={s.panelCabeza}>
        <h2 className={s.tarjetaTitulo}>Seguridad · últimos {DIAS_ALERTAS} días</h2>
        {alertas && <span className={`${s.pildora} ${n ? s.pildoraError : s.pildoraOk}`}>{n ? `${n} ${n === 1 ? 'alerta' : 'alertas'}` : 'Sin alertas'}</span>}
      </div>
      <div className={s.seguridadCifras}>
        {cifras.map(([accion, nombre, total, ayuda]) => (
          <button key={accion} type="button" className={`${s.seguridadCifra} ${total ? s.seguridadActiva : ''}`} title={ayuda} onClick={() => onFiltrar({ accion, desde })}>
            <strong>{total ?? '—'}</strong>
            <span>{nombre}</span>
          </button>
        ))}
      </div>
      {alertas?.repetidos.length > 0 && (
        <ul className={s.alertasRepetidos}>
          {alertas.repetidos.map((r) => (
            <li key={r.email ?? 'sin-correo'}>
              <button type="button" className={s.nombreBoton} onClick={() => onFiltrar({ accion: 'login.fallido', desde, usuario: r.usuarioId ?? '' })}>
                {r.email ?? 'sin correo'}
              </button>
              <span className={s.sub}>
                {r.intentos} intentos · último {formatoFecha(r.ultimo)}
                {r.usuarioId ? '' : ' · no es una persona del portal'}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className={s.tarjetaSub}>
        Una cuenta se bloquea 15 minutos después de 5 contraseñas malas seguidas.
        {alertas?.fallidos ? ` ${alertas.fallidos} ${alertas.fallidos === 1 ? 'inicio fallido' : 'inicios fallidos'} en total.` : ''}
      </p>
    </section>
  );
}
