// Uso de las apps (latido de actividad, ver gateway/public/actividad.js): cuando la uso cada persona y cuanto. El portal
// empezo a registrarlo el 2026-12-02; antes de eso no hay datos.
import { useDatos, useAbrirPersona } from './datos.jsx';
import { Avatar } from './colores.jsx';
import { enLinea, formatoRelativo } from './useCarga.js';
import s from './Admin.module.css';

// "45 min", "3 h", "2 h 10 min".
export function formatoMinutos(min) {
  if (!min) return '0 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  return resto ? `${h} h ${resto} min` : `${h} h`;
}

// Una linea para la fila de una app en la ficha de persona: "Usada hace 2 h · 3 h en 30 días" o "Sin uso registrado".
export function TextoUso({ uso }) {
  if (!uso) return <span className={s.sub}>Sin uso registrado</span>;
  return (
    <span className={s.sub}>
      Usada {formatoRelativo(uso.ultima)}
      {uso.minutos30 > 0 && ` · ${formatoMinutos(uso.minutos30)} en 30 días`}
    </span>
  );
}

// Seccion de la ficha de una app: quien la uso en los ultimos 30 dias, la mas reciente primero, y quien esta en ella ahora.
export function UsoDeApp({ app }) {
  const ix = useDatos();
  const abrirPersona = useAbrirPersona();
  const filas = (ix.datos?.uso?.personas ?? [])
    .filter((u) => u.appId === app.id && u.dias30 > 0)
    .map((u) => ({ ...u, persona: ix.personaPorId.get(u.usuarioId) }))
    .filter((u) => u.persona)
    .sort((a, b) => new Date(b.ultima) - new Date(a.ultima));
  const ahora = (ix.datos?.usuarios ?? []).filter((u) => enLinea(u) && u.ultimaAppId === app.id).length;

  return (
    <section className={s.fichaSeccion} aria-labelledby="app-uso">
      <div className={s.fichaSeccionCabecera}>
        <h3 id="app-uso">Uso en los últimos 30 días</h3>
        {ahora > 0 && <span className={`${s.pildora} ${s.pildoraOk}`}>{ahora} en línea ahora</span>}
      </div>
      {filas.length === 0 ? (
        <p className={s.sub}>Nadie la ha usado en los últimos 30 días.</p>
      ) : (
        <ul className={s.listaFilas}>
          {filas.map(({ persona: p, ultima, minutos30, dias30 }) => (
            <li key={p.id}>
              <span className={s.filaApp}>
                <Avatar nombre={p.nombre} apagado={!p.activo} />
                <span>
                  <button type="button" className={s.nombreBoton} onClick={() => abrirPersona(p.id)}>
                    {p.nombre}
                  </button>
                  <span className={s.sub}>
                    {dias30} {dias30 === 1 ? 'día' : 'días'} · {formatoMinutos(minutos30)}
                  </span>
                </span>
              </span>
              {enLinea(p) && p.ultimaAppId === app.id ? (
                <span className={`${s.pildora} ${s.pildoraOk}`}>En línea</span>
              ) : (
                <span className={s.sub}>{formatoRelativo(ultima)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
