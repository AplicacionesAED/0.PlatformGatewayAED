// Alertas de seguridad de los ultimos 7 dias (solo para administradores). Viven fuera de admin/ porque la campana del
// encabezado tambien las usa en la portada, y la administracion se carga aparte.
import { useEffect, useState } from 'react';
import { api } from './api/client.js';

export const DIAS_ALERTAS = 7;

// `activo` en false no consulta nada (personas sin rol de administrador: el servicio les negaria la consulta).
export function useAlertas(activo = true) {
  const [alertas, setAlertas] = useState(null);
  useEffect(() => {
    if (!activo) return undefined;
    let vigente = true;
    api
      .get(`/auditoria/alertas?dias=${DIAS_ALERTAS}`)
      .then((a) => vigente && setAlertas(a))
      .catch(() => {}); // sin alertas no se rompe nada: la auditoria sigue mostrando todo
    return () => {
      vigente = false;
    };
  }, [activo]);
  return alertas;
}

// Lo que pide atencion: robos de sesion, bloqueos y correos con fallos repetidos (los fallos sueltos son normales).
export const totalAlertas = (a) => (a ? a.sesionReuso + a.bloqueos + a.repetidos.length : 0);
