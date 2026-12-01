import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppWindow, ChevronLeft, ChevronRight, FileSpreadsheet, UserRoundX, UsersRound, X } from 'lucide-react';
import { api } from '../api/client.js';
import { nombrePropio } from '../nombrePropio.js';
import { Aviso, BotonIcono, Button, Cargando } from '../components/ui.jsx';
import AlertasSeguridad from './AlertasSeguridad.jsx';
import BuscarPersona from './BuscarPersona.jsx';
import { ACCIONES, describir } from './auditoriaTexto.js';
import { exportarAuditoria } from './exportarAuditoria.js';
import { useAbrirPersona, useDatos } from './datos.jsx';
import { tonoAccion } from './colores.jsx';
import s from './Admin.module.css';

const LIMITE = 50;

// "Hoy" / "Ayer" / "24 nov 2026" y, aparte, la hora (en hora de Colombia).
const ZONA = 'America/Bogota';
const diaDe = (fecha) => fecha.toLocaleDateString('en-CA', { timeZone: ZONA });
function cuando(valor) {
  const fecha = new Date(valor);
  const hoy = new Date();
  const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const dia =
    diaDe(fecha) === diaDe(hoy)
      ? 'Hoy'
      : diaDe(fecha) === diaDe(ayer)
        ? 'Ayer'
        : fecha.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA });
  return { dia, hora: fecha.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: ZONA }) };
}

// Lo que conviene revisar de las cuentas: cada aviso lleva a la lista donde se atiende.
function QueAtender() {
  const ix = useDatos();
  if (!ix.datos) return null;
  const activas = ix.datos.usuarios.filter((u) => u.activo);
  const nunca = activas.filter((u) => !u.ultimoLogin).length;
  const sinApps = activas.filter((u) => ix.appsDe(u).length === 0).length;
  const sinEquipo = activas.filter((u) => u.equipos.length === 0).length;
  const avisos = [
    nunca && [UserRoundX, `${nunca} ${nunca === 1 ? 'persona nunca ha entrado' : 'personas nunca han entrado'}`, 'Tienen cuenta activa y ningún ingreso', '/admin/personas?filtro=nunca'],
    sinApps && [AppWindow, `${sinApps} ${sinApps === 1 ? 'persona' : 'personas'} sin aplicaciones`, 'Tienen cuenta activa pero no entran a nada', '/admin/personas?filtro=sinApps'],
    sinEquipo && [UsersRound, `${sinEquipo} ${sinEquipo === 1 ? 'persona' : 'personas'} sin equipo`, 'Solo tienen accesos dados a mano', '/admin/equipos'],
  ].filter(Boolean);

  return (
    <section className={`${s.tarjeta} ${s.tarjetaPanel}`} aria-label="Qué atender">
      <div className={s.panelCabeza}>
        <h2 className={s.tarjetaTitulo}>Qué atender</h2>
        <span className={`${s.pildora} ${avisos.length ? s.pildoraAviso : s.pildoraOk}`}>
          {avisos.length ? `${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'}` : 'Todo en orden'}
        </span>
      </div>
      {avisos.map(([Icono, titulo, detalle, to]) => (
        <Link key={to} to={to} className={s.aviso}>
          <span className={s.avisoIcono} aria-hidden="true">
            <Icono size={16} strokeWidth={1.8} />
          </span>
          <span className={s.avisoTexto}>
            <strong>{titulo}</strong>
            <span className={s.sub}>{detalle}</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" className={s.filaEquipoFlecha} />
        </Link>
      ))}
    </section>
  );
}

// Los filtros viven en la URL (?accion=&usuario=&desde=&hasta=): la ficha de persona enlaza aqui con su filtro puesto.
export default function AuditoriaTab({ alertas }) {
  const ix = useDatos();
  const abrirPersona = useAbrirPersona();
  const [params, setParams] = useSearchParams();
  const accion = params.get('accion') ?? '';
  const usuario = params.get('usuario') ?? '';
  const desde = params.get('desde') ?? '';
  const hasta = params.get('hasta') ?? '';
  const [offset, setOffset] = useState(0);
  const [estado, setEstado] = useState({ filas: [], total: 0, cargando: true, error: null });
  const [exportando, setExportando] = useState(null); // null | texto de progreso
  const [errorExportar, setErrorExportar] = useState(null);

  // Desde las alertas: reemplaza todos los filtros por los de la alerta.
  const filtrarAlerta = (filtros) => {
    setOffset(0);
    setParams(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)));
  };

  const exportar = async () => {
    setErrorExportar(null);
    try {
      await exportarAuditoria({ accion, usuario, desde, hasta }, ix, setExportando);
    } catch (err) {
      setErrorExportar(err.message);
    } finally {
      setExportando(null);
    }
  };

  const fijar = (clave, valor) => {
    setOffset(0);
    setParams((p) => {
      const n = new URLSearchParams(p);
      if (valor) n.set(clave, String(valor));
      else n.delete(clave);
      return n;
    });
  };

  useEffect(() => {
    let vigente = true;
    const q = new URLSearchParams({ limit: String(LIMITE), offset: String(offset) });
    if (accion) q.set('accion', accion);
    if (usuario) q.set('usuarioId', usuario);
    if (desde) q.set('desde', desde);
    if (hasta) q.set('hasta', hasta);
    setEstado((e) => ({ ...e, cargando: true }));
    api
      .pagina(`/auditoria?${q}`)
      .then(({ data, meta }) => vigente && setEstado({ filas: data, total: meta.total ?? 0, cargando: false, error: null }))
      .catch((err) => vigente && setEstado((e) => ({ ...e, cargando: false, error: err.message })));
    return () => {
      vigente = false;
    };
  }, [accion, usuario, desde, hasta, offset]);

  const desdeN = estado.total === 0 ? 0 : offset + 1;
  const hastaN = Math.min(offset + LIMITE, estado.total);
  const persona = usuario ? ix.personaPorId?.get(Number(usuario)) : null;
  const hayFiltros = accion || usuario || desde || hasta;

  return (
    <>
      <div className={s.paneles}>
        <QueAtender />
        <AlertasSeguridad alertas={alertas} onFiltrar={filtrarAlerta} />
      </div>

    <section aria-label="Registro de auditoría" className={s.tarjeta}>
      <div className={s.tarjetaCabeza}>
        <div>
          <h2 className={s.tarjetaTitulo}>Registro</h2>
          <p className={s.tarjetaSub}>{usuario ? 'Lo que hizo la persona y lo que se hizo sobre ella (su cuenta, sus accesos y sus equipos).' : 'Cambios de administración e inicios de sesión.'}</p>
        </div>
        <Button variante="secundario" icono={FileSpreadsheet} onClick={exportar} disabled={Boolean(exportando) || estado.total === 0}>
          {exportando ?? 'Exportar a Excel'}
        </Button>
      <div className={`${s.filtrosAuditoria} ${s.filaCompleta}`}>
        <label className={s.filtro}>
          <span>Acción</span>
          <select value={accion} onChange={(e) => fijar('accion', e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(ACCIONES).map(([valor, nombre]) => (
              <option key={valor} value={valor}>{nombre}</option>
            ))}
          </select>
        </label>
        <label className={s.filtro}>
          <span>Desde</span>
          <input type="date" value={desde} max={hasta || undefined} onChange={(e) => fijar('desde', e.target.value)} />
        </label>
        <label className={s.filtro}>
          <span>Hasta</span>
          <input type="date" value={hasta} min={desde || undefined} onChange={(e) => fijar('hasta', e.target.value)} />
        </label>
        <div className={s.filtroPersona}>
          {usuario ? (
            <span className={s.personaElegida}>
              Persona: <strong>{persona?.nombre ?? `#${usuario}`}</strong>
              <BotonIcono icono={X} etiqueta="Quitar el filtro de persona" onClick={() => fijar('usuario', '')} />
            </span>
          ) : (
            <BuscarPersona personas={ix.datos?.usuarios ?? []} etiqueta="Filtrar por persona" placeholder="Filtrar por persona…" onElegir={(p) => fijar('usuario', p.id)} />
          )}
        </div>
        {hayFiltros && (
          <Button variante="secundario" onClick={() => { setOffset(0); setParams({}); }}>
            Quitar filtros
          </Button>
        )}
      </div>
      </div>

      {estado.error && <Aviso>{estado.error}</Aviso>}
      {errorExportar && <Aviso>{errorExportar}</Aviso>}
      {estado.cargando && estado.filas.length === 0 ? (
        <Cargando />
      ) : (
        <div className={s.tablaCaja}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th scope="col">Cuándo</th>
                <th scope="col">Quién</th>
                <th scope="col">Acción</th>
                <th scope="col">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {estado.filas.map((f) => {
                const c = cuando(f.creado_en);
                return (
                <tr key={f.id}>
                  <td className={s.nowrap}>
                    <span className={s.cuandoDia}>{c.dia}</span>
                    <span className={s.sub}>{c.hora}</span>
                  </td>
                  <td>
                    {f.actor ? (
                      <button type="button" className={s.nombreBoton} title={f.actor.email} onClick={() => abrirPersona(f.actor_id)}>
                        {nombrePropio(f.actor.nombre)}
                      </button>
                    ) : (
                      <span className={s.sub}>—</span>
                    )}
                  </td>
                  <td>
                    <span className={`${s.accion} ${s[`tono_${tonoAccion(f.accion)}`]}`}>{ACCIONES[f.accion] ?? f.accion}</span>
                  </td>
                  <td className={s.detalle}>
                    {describir(f, ix)}
                    {f.ip ? <span className={s.sub}>IP {f.ip}</span> : null}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          {estado.filas.length === 0 && <p className={s.vacio}>No hay registros.</p>}
        </div>
      )}

      {estado.total > 0 && (
        <nav className={s.tarjetaPie} aria-label="Páginas del registro">
          <span aria-live="polite">
            Mostrando {desdeN}–{hastaN} de {estado.total} {estado.total === 1 ? 'registro' : 'registros'}
          </span>
          <div className={s.paginas}>
            <Button variante="secundario" icono={ChevronLeft} disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - LIMITE))} aria-label="Página anterior" />
            <Button variante="secundario" icono={ChevronRight} disabled={hastaN >= estado.total} onClick={() => setOffset(offset + LIMITE)} aria-label="Página siguiente" />
          </div>
        </nav>
      )}
    </section>
    </>
  );
}
