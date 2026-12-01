import { useMemo, useState } from 'react';
import { ArrowRightLeft, ChevronRight, ClipboardList, UserMinus, UserPlus, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { api } from '../api/client.js';
import { Aviso, BotonIcono, Button, Campo, Cargando, Modal } from '../components/ui.jsx';
import BuscarPersona from './BuscarPersona.jsx';
import ListaPaginada from './ListaPaginada.jsx';
import { ConfirmarQuitarApp, OfrecerLimpieza } from './Impacto.jsx';
import { AgregarVarios, MoverMiembros, QuitarMiembros } from './AccionesLote.jsx';
import { FILTROS_PERSONA } from './filtrosPersona.js';

const textoPersona = (m) => `${m.nombre} ${m.email}`;
import { fijarMiembros, useAbrirPersona, useDatos } from './datos.jsx';
import { Avatar, IconoApp, IconoEquipo, MiniApp, colorDe } from './colores.jsx';
import { Cifra, Resumen } from './Resumen.jsx';
import { SelectorAplicacion } from './Selector.jsx';
import s from './Admin.module.css';

function ModalEquipo({ equipo, abierto, onCerrar, onGuardado }) {
  const [nombre, setNombre] = useState(equipo?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(equipo?.descripcion ?? '');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const r = equipo ? await api.patch(`/equipos/${equipo.id}`, { nombre, descripcion: descripcion || null }) : await api.post('/equipos', { nombre, descripcion: descripcion || null });
      onGuardado(r);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  // Vista previa en vivo de como se vera el equipo (iniciales y color; uno nuevo toma su color definitivo al crearse).
  const vista = { id: equipo?.id ?? 0, nombre: nombre.trim() || 'Nuevo equipo' };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      icono={equipo ? Pencil : Users}
      titulo={equipo ? 'Editar equipo' : 'Nuevo equipo'}
      descripcion="Un equipo agrupa personas para darles acceso a varias aplicaciones de una vez."
      ancho={540}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar}>Cancelar</Button>
          <Button type="submit" form="form-equipo" icono={equipo ? undefined : Plus} cargando={enviando} disabled={!nombre.trim()}>
            {equipo ? 'Guardar cambios' : 'Crear equipo'}
          </Button>
        </>
      }
    >
      <form id="form-equipo" onSubmit={guardar} className={s.formulario} noValidate>
        <div className={s.vistaPrevia} style={{ '--c': colorDe(vista.id) }} aria-hidden="true">
          <IconoEquipo equipo={vista} grande />
          <div>
            <strong>{vista.nombre}</strong>
            <span className={s.sub}>{descripcion.trim() || 'Sin descripción'}</span>
            <span className={s.sub}>{equipo ? `${equipo.miembros.length} ${equipo.miembros.length === 1 ? 'miembro' : 'miembros'}` : 'Así se verá en la lista de equipos'}</span>
          </div>
        </div>
        <Campo etiqueta="Nombre" ayuda="Corto y claro: por área, obra o función (p. ej. Contabilidad, Obra Kristal Blu).">
          {(id, aria) => <input id={id} {...aria} type="text" required maxLength={120} data-autofocus value={nombre} onChange={(e) => setNombre(e.target.value)} />}
        </Campo>
        <Campo etiqueta="Descripción (opcional)" ayuda={`${descripcion.length}/500`}>
          {(id, aria) => <textarea id={id} {...aria} rows={3} maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />}
        </Campo>
        {!equipo && <Aviso tipo="info">Al crearlo se abre su ficha para darle aplicaciones y agregar miembros.</Aviso>}
        {error && <Aviso>{error}</Aviso>}
      </form>
    </Modal>
  );
}

// Quien pierde que al eliminar un equipo (lo que tengan directo o por otros equipos lo conservan).
function ImpactoEliminar({ equipo }) {
  const ix = useDatos();
  const filas = ix.impactoEliminarEquipo(equipo);
  if (filas.length === 0) {
    return <p>Nadie pierde acceso: {equipo.miembros.length ? 'sus miembros tienen sus aplicaciones por otro camino o el equipo no da ninguna.' : 'el equipo no tiene miembros.'}</p>;
  }
  return (
    <>
      <p>
        <strong>{filas.length}</strong> {filas.length === 1 ? 'persona pierde' : 'personas pierden'} aplicaciones que solo les daba este equipo:
      </p>
      <ul className={s.resumenPersonas}>
        {filas.slice(0, 6).map(({ persona, apps }) => (
          <li key={persona.id}>
            <Avatar nombre={persona.nombre} />
            <span>{persona.nombre}</span>
            <span className={s.miniApps}>
              {apps.map((a) => (
                <MiniApp key={a.id} app={a} />
              ))}
            </span>
          </li>
        ))}
        {filas.length > 6 && <li className={s.sub}>y {filas.length - 6} más</li>}
      </ul>
    </>
  );
}

// Todo lo de un equipo: sus aplicaciones y sus miembros (se agregan de a uno con el buscador).
function FichaEquipo({ equipo, onCerrar, onEditar, onEliminar }) {
  const ix = useDatos();
  const abrirPersona = useAbrirPersona();
  const [error, setError] = useState(null);
  const [pendientes, setPendientes] = useState(() => new Set());
  const [quitandoApp, setQuitandoApp] = useState(null);
  const [lote, setLote] = useState(null); // { tipo: 'quitar' | 'mover' | 'agregar', personas? }
  const [limpieza, setLimpieza] = useState(null); // { app, lista }
  const [appNueva, setAppNueva] = useState('');

  // Devuelve si salio bien.
  async function tras(promesa) {
    setError(null);
    try {
      await promesa;
      await ix.recargar();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  // Quitar una app al equipo pasa por el dialogo de impacto; darla ofrece limpiar los accesos directos que sobren.
  async function alternarApp(app) {
    if (ix.deEquipo.get(equipo.id)?.has(app.id)) {
      setQuitandoApp(app);
      return;
    }
    const lista = ix.redundantes(app.id, equipo);
    setPendientes((x) => new Set(x).add(app.id));
    await tras(api.post('/accesos', { appId: app.id, equipoId: equipo.id }));
    setPendientes((x) => {
      const n = new Set(x);
      n.delete(app.id);
      return n;
    });
    if (lista.length) setLimpieza({ app, lista });
  }

  const ids = equipo.miembros.map((m) => m.id);
  const miembros = new Set(ids);
  // Miembros como personas completas (estado, ultimo ingreso) para los filtros de la lista.
  const personasMiembro = useMemo(
    () => equipo.miembros.map((m) => ix.personaPorId.get(m.id) ?? m).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [equipo.miembros, ix.personaPorId]
  );
  const inactivas = personasMiembro.filter((u) => u.activo === false);
  // Aplicaciones: las que da el equipo en la lista; las demas, en el selector para darlas.
  const daApp = (a) => Boolean(ix.deEquipo.get(equipo.id)?.has(a.id));
  const susApps = (ix.datos?.apps ?? []).filter(daApp);
  const otrasApps = (ix.datos?.apps ?? []).filter((a) => !daApp(a));

  return (
    <Modal abierto onCerrar={onCerrar} titulo={equipo.nombre} ancho={760} lateral>
      <div className={s.fichaHero} style={{ '--c': colorDe(equipo.id) }}>
        <IconoEquipo equipo={equipo} grande />
        <div className={s.fichaHeroTexto}>
          <span className={s.fichaHeroCifra}>{equipo.miembros.length}</span>
          <span className={s.fichaHeroDato}>{equipo.miembros.length === 1 ? 'miembro' : 'miembros'}{equipo.descripcion ? ` · ${equipo.descripcion}` : ''}</span>
        </div>
      </div>
      <div className={s.fichaAcciones}>
        <Button variante="secundario" icono={Pencil} onClick={onEditar}>Editar</Button>
        <Button variante="secundario" icono={Trash2} onClick={onEliminar}>Eliminar equipo</Button>
      </div>
      {error && <Aviso>{error}</Aviso>}

      <section className={s.fichaSeccion} aria-labelledby="equipo-apps">
        <h3 id="equipo-apps">Aplicaciones</h3>
        <p className={s.sub}>Todos los miembros entran a estas aplicaciones.</p>
        {susApps.length === 0 ? (
          <p className={s.sub}>El equipo aún no da ninguna aplicación.</p>
        ) : (
          <ul className={s.listaFilas}>
            {susApps.map((a) => (
              <li key={a.id}>
                <span className={s.filaApp}>
                  <IconoApp app={a} tam={16} />
                  <span>
                    {a.nombre}
                    {!a.activa && <span className={s.sub}>Aplicación inactiva</span>}
                  </span>
                </span>
                <BotonIcono icono={X} etiqueta={`Quitar ${a.nombre} al equipo ${equipo.nombre}`} disabled={pendientes.has(a.id)} onClick={() => alternarApp(a)} />
              </li>
            ))}
          </ul>
        )}
        {otrasApps.length > 0 && (
          <div className={s.agregar}>
            <SelectorAplicacion apps={otrasApps} valor={appNueva} onCambiar={setAppNueva} vacio="Dar una aplicación al equipo…" etiqueta="Aplicación que dar al equipo" />
            <Button
              variante="secundario"
              icono={Plus}
              disabled={!appNueva}
              onClick={() => {
                const app = ix.appPorId.get(Number(appNueva));
                setAppNueva('');
                if (app) alternarApp(app);
              }}
            >
              Agregar
            </Button>
          </div>
        )}
      </section>

      <section className={s.fichaSeccion} aria-labelledby="equipo-miembros">
        <div className={s.fichaSeccionCabecera}>
          <h3 id="equipo-miembros">Miembros ({equipo.miembros.length})</h3>
          <span className={s.fichaSeccionAcciones}>
            {inactivas.length > 0 && (
              <Button variante="secundario" icono={UserMinus} onClick={() => setLote({ tipo: 'quitar', personas: inactivas })}>
                Quitar {inactivas.length} {inactivas.length === 1 ? 'inactiva' : 'inactivas'}
              </Button>
            )}
            <Button variante="secundario" icono={ClipboardList} onClick={() => setLote({ tipo: 'agregar' })}>
              Agregar varios
            </Button>
          </span>
        </div>
        <BuscarPersona
          personas={ix.datos?.usuarios ?? []}
          excluir={miembros}
          etiqueta={`Buscar persona para agregar a ${equipo.nombre}`}
          placeholder="Agregar una persona al equipo…"
          icono={UserPlus}
          onElegir={async (p) => {
            if (await tras(fijarMiembros(equipo, [...ids, p.id]))) ix.preguntarAlEntrar(equipo.id, [p.id]);
          }}
        />
        <ListaPaginada
          items={personasMiembro}
          etiqueta={`los miembros de ${equipo.nombre}`}
          vacio="Sin miembros."
          textoDe={textoPersona}
          filtros={FILTROS_PERSONA}
          claseDe={(u) => (u.activo === false ? s.inactiva : '')}
          acciones={(sel) => (
            <>
              <Button variante="secundario" icono={UserMinus} onClick={() => setLote({ tipo: 'quitar', personas: sel })}>
                Sacar del equipo
              </Button>
              <Button variante="secundario" icono={ArrowRightLeft} onClick={() => setLote({ tipo: 'mover', personas: sel })}>
                Mover o copiar
              </Button>
            </>
          )}
          renderItem={(u) => (
            <>
              <div className={s.personaCelda}>
                <Avatar nombre={u.nombre} />
                <span>
                  <button type="button" className={s.nombreBoton} onClick={() => abrirPersona(u.id)}>{u.nombre}</button>
                  <span className={s.sub}>{u.email}{u.activo === false ? ' · inactiva' : ''}</span>
                </span>
              </div>
              <BotonIcono icono={X} etiqueta={`Sacar a ${u.nombre} de ${equipo.nombre}`} onClick={() => setLote({ tipo: 'quitar', personas: [u] })} />
            </>
          )}
        />
      </section>

      {lote?.tipo === 'quitar' && <QuitarMiembros equipo={equipo} personas={lote.personas} onCerrar={() => setLote(null)} />}
      {lote?.tipo === 'mover' && <MoverMiembros equipo={equipo} personas={lote.personas} onCerrar={() => setLote(null)} />}
      {lote?.tipo === 'agregar' && (
        <AgregarVarios
          titulo={`Agregar varias personas a ${equipo.nombre}`}
          yaEstan={miembros}
          boton="Agregar al equipo"
          onAgregar={(nuevas) => fijarMiembros(equipo, [...ids, ...nuevas.map((p) => p.id)])}
          alTerminar={(nuevas) => ix.preguntarAlEntrar(equipo.id, nuevas.map((p) => p.id))}
          onCerrar={() => setLote(null)}
        />
      )}

      {quitandoApp && <ConfirmarQuitarApp equipo={equipo} app={quitandoApp} onCerrar={() => setQuitandoApp(null)} />}
      {limpieza && (
        <OfrecerLimpieza
          app={limpieza.app}
          lista={limpieza.lista}
          motivo={`${equipo.nombre} ya da ${limpieza.app.nombre} a ${limpieza.lista.length === 1 ? 'esta persona' : 'estas personas'}.`}
          onCerrar={() => setLimpieza(null)}
        />
      )}
    </Modal>
  );
}

export default function EquiposTab() {
  const ix = useDatos();
  const [formulario, setFormulario] = useState(null); // { equipo? }
  const [abierto, setAbierto] = useState(null); // id
  const [aEliminar, setAEliminar] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    setEliminando(true);
    setErrorAccion(null);
    try {
      await api.delete(`/equipos/${aEliminar.id}`);
      setAEliminar(null);
      setAbierto(null);
      await ix.recargar();
    } catch (err) {
      setErrorAccion(err.message);
      setAEliminar(null);
    } finally {
      setEliminando(false);
    }
  }

  if (ix.cargando && !ix.datos) return <Cargando />;
  const equipos = ix.datos?.equipos ?? [];
  const equipo = abierto != null ? ix.equipoPorId.get(abierto) : null;

  const personas = ix.datos?.usuarios ?? [];
  const conEquipo = personas.filter((u) => u.equipos.length > 0).length;
  const sinEquipo = personas.filter((u) => u.activo && u.equipos.length === 0).length;

  return (
    <>
      <Resumen>
        <Cifra etiqueta="Equipos" valor={equipos.length} nota="Un equipo da acceso a varias personas a la vez" />
        <Cifra etiqueta="Personas en algún equipo" valor={`${conEquipo} de ${personas.length}`} parte={personas.length ? conEquipo / personas.length : 0} />
        <Cifra
          etiqueta="Sin equipo"
          pildora={`${sinEquipo} ${sinEquipo === 1 ? 'persona' : 'personas'}`}
          tono={sinEquipo ? 'aviso' : 'ok'}
          nota="Personas activas que solo tienen accesos dados a mano"
        />
      </Resumen>

      {(ix.error || errorAccion) && <Aviso>{errorAccion || ix.error}</Aviso>}

    <section aria-label="Equipos" className={s.tarjeta}>
      <div className={s.tarjetaCabeza}>
        <div>
          <h2 className={s.tarjetaTitulo}>Equipos</h2>
          <p className={s.tarjetaSub}>Agrupan personas para darles acceso a aplicaciones de una vez. Solo existen en este portal.</p>
        </div>
        <Button icono={Plus} onClick={() => setFormulario({})}>Nuevo equipo</Button>
      </div>

      {equipos.length === 0 && <p className={s.vacio}>Aún no hay equipos.</p>}
      {/* Filas: identidad, miembros, aplicaciones del equipo y flecha. */}
      <div className={s.filasEquipo}>
        {equipos.map((e) => {
          const apps = [...(ix.deEquipo.get(e.id)?.keys() ?? [])].map((id) => ix.appPorId.get(id)).filter(Boolean);
          return (
            <button key={e.id} type="button" className={s.filaEquipo} style={{ '--c': colorDe(e.id) }} onClick={() => setAbierto(e.id)}>
              <IconoEquipo equipo={e} />
              <span className={s.filaEquipoTexto}>
                <strong>{e.nombre}</strong>
                <span className={s.sub}>{e.descripcion || 'Sin descripción'}</span>
              </span>
              <span className={s.filaEquipoMiembros}>
                <span className={s.pilaAvatares} aria-hidden="true">
                  {e.miembros.slice(0, 4).map((m) => (
                    <Avatar key={m.id} nombre={m.nombre} />
                  ))}
                </span>
                <span className={s.filaEquipoCifra}>
                  {e.miembros.length} {e.miembros.length === 1 ? 'persona' : 'personas'}
                </span>
              </span>
              <span className={s.filaEquipoApps} aria-label={apps.length ? `Aplicaciones: ${apps.map((a) => a.nombre).join(', ')}` : 'Sin aplicaciones'}>
                {apps.length ? apps.map((a) => <MiniApp key={a.id} app={a} tam={32} />) : <span className={s.ninguna}>Sin aplicaciones</span>}
              </span>
              <ChevronRight size={18} aria-hidden="true" className={s.filaEquipoFlecha} />
            </button>
          );
        })}
      </div>
    </section>

      {equipo && (
        <FichaEquipo
          key={equipo.id}
          equipo={equipo}
          onCerrar={() => setAbierto(null)}
          onEditar={() => setFormulario({ equipo })}
          onEliminar={() => setAEliminar(equipo)}
        />
      )}
      {formulario && (
        <ModalEquipo
          key={formulario.equipo?.id ?? 'nuevo'}
          equipo={formulario.equipo}
          abierto
          onCerrar={() => setFormulario(null)}
          onGuardado={(r) => {
            setFormulario(null);
            // Un equipo nuevo se abre de una vez para darle aplicaciones y miembros.
            if (!formulario.equipo && r?.id) setAbierto(r.id);
            ix.recargar();
          }}
        />
      )}
      <Modal
        abierto={Boolean(aEliminar)}
        onCerrar={() => setAEliminar(null)}
        titulo={`Eliminar ${aEliminar?.nombre ?? ''}`}
        icono={Trash2}
        tono="peligro"
        descripcion="Esta acción no se puede deshacer."
        pie={
          <>
            <Button variante="secundario" onClick={() => setAEliminar(null)}>Cancelar</Button>
            <Button variante="peligro" icono={Trash2} cargando={eliminando} onClick={eliminar}>Eliminar equipo</Button>
          </>
        }
      >
        {aEliminar && <ImpactoEliminar equipo={aEliminar} />}
      </Modal>
    </>
  );
}
