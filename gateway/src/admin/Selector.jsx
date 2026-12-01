import { useEffect, useId, useRef, useState } from 'react';
import { AppWindow, Check, ChevronDown, Users } from 'lucide-react';
import { MiniApp, MiniEquipo, colorApp, colorDe } from './colores.jsx';
import s from './Admin.module.css';

// Desplegable con icono, nombre y un dato a la derecha (un <select> nativo no puede mostrar iconos). Mismo patron listbox que
// SelectorApp: boton que abre una lista; flechas, Enter y Escape; se cierra al hacer clic afuera.
//   opciones: [{ valor, nombre, icono, color, detalle }]   valor: el elegido ('' = ninguno)   vacio: texto sin nada elegido
//   iconoVacio: icono del boton sin nada elegido   redondo: ese icono en circulo (equipos)
//   id y aria-*: para usarlo dentro de <Campo> (la etiqueta apunta al boton)
//   enLinea: la lista se abre debajo empujando el contenido (en dialogos chicos una lista flotante quedaria recortada)
function Selector({ opciones, valor, onCambiar, vacio, iconoVacio: IconoVacio, redondo = false, etiqueta, nombreLista, enLinea = false, id: idBoton, ...aria }) {
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(0);
  const raiz = useRef(null);
  const boton = useRef(null);
  const lista = useRef(null);
  const id = useId();

  const indiceElegido = opciones.findIndex((o) => o.valor === valor);
  const elegido = opciones[indiceElegido] ?? null;

  useEffect(() => {
    if (!abierto) return undefined;
    setActiva(Math.max(0, indiceElegido));
    lista.current?.focus();
    const fuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false);
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  function elegir(i) {
    onCambiar(opciones[i].valor);
    setAbierto(false);
    boton.current?.focus();
  }

  function teclas(e) {
    if (e.key === 'ArrowDown') setActiva((i) => Math.min(opciones.length - 1, i + 1));
    else if (e.key === 'ArrowUp') setActiva((i) => Math.max(0, i - 1));
    else if (e.key === 'Home') setActiva(0);
    else if (e.key === 'End') setActiva(opciones.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') elegir(activa);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      // Escape tambien cerraria el dialogo que lo contiene: aqui solo cierra la lista.
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        boton.current?.focus();
      }
      setAbierto(false);
      return;
    } else return;
    e.preventDefault();
  }

  return (
    <div className={`${s.selectorCampo} ${redondo ? s.selectorRedondo : ''} ${enLinea ? s.selectorEnLinea : ''}`} ref={raiz}>
      <button
        ref={boton}
        id={idBoton}
        type="button"
        className={`${s.selectorBoton} ${elegido ? '' : s.selectorVacio}`}
        style={elegido ? { '--c': elegido.color } : undefined}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={etiqueta ? `${etiqueta}: ${elegido ? elegido.nombre : 'ninguna'}` : undefined}
        {...aria}
        onClick={() => setAbierto((a) => !a)}
        onKeyDown={(e) => (e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.preventDefault(), setAbierto(true))}
      >
        {elegido ? (
          elegido.icono
        ) : (
          <span className={s.selectorTodas} aria-hidden="true">
            <IconoVacio size={14} strokeWidth={2} />
          </span>
        )}
        <span className={s.selectorNombre}>{elegido ? elegido.nombre : vacio}</span>
        {elegido?.detalle && <span className={s.chipTotal}>{elegido.detalle}</span>}
        <ChevronDown size={16} aria-hidden="true" className={s.selectorFlecha} />
      </button>
      {abierto && (
        <ul
          ref={lista}
          id={id}
          role="listbox"
          tabIndex={-1}
          className={s.selectorLista}
          aria-label={nombreLista}
          aria-activedescendant={`${id}-${activa}`}
          onKeyDown={teclas}
        >
          {opciones.map((o, i) => (
            <li
              key={o.valor}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === indiceElegido}
              className={`${s.selectorOpcion} ${i === activa ? s.selectorOpcionActiva : ''}`}
              style={{ '--c': o.color }}
              onPointerEnter={() => setActiva(i)}
              onClick={() => elegir(i)}
            >
              {o.icono}
              <span className={s.selectorNombre}>{o.nombre}</span>
              {o.detalle && <span className={s.chipTotal}>{o.detalle}</span>}
              {i === indiceElegido && <Check size={16} aria-hidden="true" className={s.selectorCheck} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Equipo con su icono y color; a la derecha, sus miembros (o lo que diga `detalle(e)`). valor: id como string.
export function SelectorEquipo({ equipos, detalle, vacio = 'Elige un equipo…', ...props }) {
  const opciones = equipos.map((e) => ({
    valor: String(e.id),
    nombre: e.nombre,
    icono: <MiniEquipo equipo={e} tam={26} />,
    color: colorDe(e.id),
    detalle: detalle ? detalle(e) : `${e.miembros.length} ${e.miembros.length === 1 ? 'miembro' : 'miembros'}`,
  }));
  return <Selector opciones={opciones} vacio={vacio} iconoVacio={Users} redondo nombreLista="Equipos" {...props} />;
}

// Aplicacion con su icono y color; a la derecha, "inactiva" si lo esta. valor: id como string.
export function SelectorAplicacion({ apps, vacio = 'Elige una aplicación…', ...props }) {
  const opciones = apps.map((a) => ({
    valor: String(a.id),
    nombre: a.nombre,
    icono: <MiniApp app={a} tam={26} />,
    color: colorApp(a),
    detalle: a.activa ? null : 'inactiva',
  }));
  return <Selector opciones={opciones} vacio={vacio} iconoVacio={AppWindow} nombreLista="Aplicaciones" {...props} />;
}
