import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Users } from 'lucide-react';
import { MiniEquipo, colorDe } from './colores.jsx';
import s from './Admin.module.css';

// Selector de equipo con su icono, nombre y miembros (un <select> nativo no puede mostrar iconos). Mismo patron listbox que
// SelectorApp: boton que abre una lista; flechas, Enter y Escape; se cierra al hacer clic afuera.
//   equipos: lista de equipos   valor: id del equipo como string ('' = ninguno)   vacio: texto cuando no hay ninguno elegido
//   detalle(e): texto opcional al lado del nombre   id y aria-*: para usarlo dentro de <Campo> (la etiqueta apunta al boton)
//   enLinea: la lista se abre debajo empujando el contenido (en dialogos chicos una lista flotante quedaria recortada)
export default function SelectorEquipo({ equipos, valor, onCambiar, vacio = 'Elige un equipo…', detalle, etiqueta, enLinea = false, id: idBoton, ...aria }) {
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(0);
  const raiz = useRef(null);
  const boton = useRef(null);
  const lista = useRef(null);
  const id = useId();

  const indiceElegido = equipos.findIndex((e) => String(e.id) === valor);
  const elegido = equipos[indiceElegido] ?? null;

  useEffect(() => {
    if (!abierto) return undefined;
    setActiva(Math.max(0, indiceElegido));
    lista.current?.focus();
    const fuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false);
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  function elegir(i) {
    onCambiar(String(equipos[i].id));
    setAbierto(false);
    boton.current?.focus();
  }

  function teclas(e) {
    if (e.key === 'ArrowDown') setActiva((i) => Math.min(equipos.length - 1, i + 1));
    else if (e.key === 'ArrowUp') setActiva((i) => Math.max(0, i - 1));
    else if (e.key === 'Home') setActiva(0);
    else if (e.key === 'End') setActiva(equipos.length - 1);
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

  const miembros = (e) => `${e.miembros.length} ${e.miembros.length === 1 ? 'miembro' : 'miembros'}`;

  return (
    <div className={`${s.selectorEquipo} ${enLinea ? s.selectorEnLinea : ''}`} ref={raiz}>
      <button
        ref={boton}
        id={idBoton}
        type="button"
        className={`${s.selectorBoton} ${elegido ? '' : s.selectorVacio}`}
        style={elegido ? { '--c': colorDe(elegido.id) } : undefined}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={etiqueta ? `${etiqueta}: ${elegido ? elegido.nombre : 'ninguno'}` : undefined}
        {...aria}
        onClick={() => setAbierto((a) => !a)}
        onKeyDown={(e) => (e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.preventDefault(), setAbierto(true))}
      >
        {elegido ? (
          <MiniEquipo equipo={elegido} tam={26} />
        ) : (
          <span className={s.selectorTodas} aria-hidden="true">
            <Users size={14} strokeWidth={2} />
          </span>
        )}
        <span className={s.selectorNombre}>{elegido ? elegido.nombre : vacio}</span>
        {elegido && <span className={s.chipTotal}>{detalle?.(elegido) ?? miembros(elegido)}</span>}
        <ChevronDown size={16} aria-hidden="true" className={s.selectorFlecha} />
      </button>
      {abierto && (
        <ul
          ref={lista}
          id={id}
          role="listbox"
          tabIndex={-1}
          className={s.selectorLista}
          aria-label="Equipos"
          aria-activedescendant={`${id}-${activa}`}
          onKeyDown={teclas}
        >
          {equipos.map((e, i) => (
            <li
              key={e.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === indiceElegido}
              className={`${s.selectorOpcion} ${i === activa ? s.selectorOpcionActiva : ''}`}
              style={{ '--c': colorDe(e.id) }}
              onPointerEnter={() => setActiva(i)}
              onClick={() => elegir(i)}
            >
              <MiniEquipo equipo={e} tam={26} />
              <span className={s.selectorNombre}>{e.nombre}</span>
              <span className={s.chipTotal}>{detalle?.(e) ?? miembros(e)}</span>
              {i === indiceElegido && <Check size={16} aria-hidden="true" className={s.selectorCheck} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
