import { APPS } from '../apps.js';
import { FOTOS } from '../fotos.js';
import s from './Auth.module.css';

// Marco comun del login y del cambio de contraseña: panel de marca (foto bajo velo azul marino, frase y las aplicaciones
// disponibles con su icono y area) y tarjeta del formulario.
export default function AuthLayout({ titulo, subtitulo, children }) {
  return (
    <main className={s.pagina}>
      <aside className={s.marca} aria-hidden="true">
        <img className={s.fondo} src={FOTOS[0].src} alt="" />
        <div className={s.marcaContenido}>
          <div className={s.marcaArriba}>
            <span className={s.logoBloque}>
              <img className={s.logo} src={`${import.meta.env.BASE_URL}aed-logo.png`} alt="" />
              <span className={s.producto}>Plataforma</span>
            </span>
            <span className={s.pie}>{FOTOS[0].pie}</span>
          </div>
          <div>
            <p className={s.frase}>Las herramientas de AED, en un solo lugar.</p>
            <p className={s.bajada}>Una sola cuenta para contratación, cartera, presupuesto, gestión humana y obra.</p>
            <ul className={s.apps}>
              {APPS.filter((a) => a.estado === 'disponible').map((a) => (
                <li key={a.id} className={s.app}>
                  <span className={s.appIcono} style={{ '--acento': a.acento }}>
                    <a.icono size={16} strokeWidth={2} />
                  </span>
                  <strong>{a.nombre}</strong>
                  <span className={s.appArea}>{a.area}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <section className={s.panel}>
        <div className={s.tarjeta}>
          <img className={s.logoMovil} src={`${import.meta.env.BASE_URL}aed-logo.png`} alt="AED" />
          <header className={s.cabecera}>
            <h1>{titulo}</h1>
            {subtitulo && <p>{subtitulo}</p>}
          </header>
          {children}
        </div>
      </section>
    </main>
  );
}
