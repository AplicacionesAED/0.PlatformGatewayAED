import s from './Admin.module.css';

// Franja de cifras arriba de cada pestaña: una tarjeta blanca partida en celdas (rediseno 2026-12-01).
export function Resumen({ children }) {
  return (
    <section aria-label="Resumen" className={s.resumen}>
      {children}
    </section>
  );
}

// Una celda: etiqueta y, debajo, la cifra (grande, o mediana si lleva barra), o una pildora cuando es algo por atender.
// `parte` (0 a 1) dibuja la barra de proporcion. `tono` de la pildora: 'aviso' (hay algo) u 'ok' (nada pendiente).
export function Cifra({ etiqueta, valor, nota, parte, pildora, tono = 'aviso' }) {
  return (
    <div className={s.resumenCelda}>
      <div className={s.resumenEtiqueta}>{etiqueta}</div>
      {pildora != null ? (
        <div className={s.resumenPildora}>
          <span className={`${s.pildora} ${tono === 'ok' ? s.pildoraOk : s.pildoraAviso}`}>{pildora}</span>
        </div>
      ) : (
        <div className={parte != null ? s.resumenValorMedio : s.resumenValor}>{valor}</div>
      )}
      {parte != null && (
        <div className={s.barraProgreso} role="img" aria-label={`${Math.round(parte * 100)} %`}>
          <span style={{ width: `${Math.min(100, parte * 100)}%` }} />
        </div>
      )}
      {nota && <div className={s.resumenNota}>{nota}</div>}
    </div>
  );
}
