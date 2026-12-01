// Uso de cada app por persona y dia, a partir del latido de actividad. Cada latido contado suma los minutos que separa el
// script entre avisos (MINUTOS_POR_LATIDO); dos latidos muy seguidos (varias pestañas abiertas) no suman dos veces.
const { QueryTypes } = require('sequelize');
const sequelize = require('../../config/db');
const { App, Usuario } = require('../../models');

const MINUTOS_POR_LATIDO = 2;
const SEPARACION_MINIMA_S = 90;
const ZONA = 'America/Bogota';

// Dia en hora de Colombia, como 'YYYY-MM-DD'.
const diaDe = (fecha) => fecha.toLocaleDateString('en-CA', { timeZone: ZONA });

// La app sale del primer tramo de la ruta (el gateway publica cada app en /<slug>/). El catalogo casi no cambia: se guarda
// unos minutos en memoria.
let catalogo = null;
let catalogoHasta = 0;
async function appPorSlug(slug) {
  if (!catalogo || Date.now() > catalogoHasta) {
    catalogo = new Map((await App.findAll({ attributes: ['id', 'slug'], raw: true })).map((a) => [a.slug, a.id]));
    catalogoHasta = Date.now() + 5 * 60 * 1000;
  }
  return catalogo.get(slug) ?? null;
}

async function appDeRuta(ruta) {
  if (typeof ruta !== 'string') return null;
  const tramo = ruta.split('?')[0].split('/').filter(Boolean)[0];
  return tramo ? appPorSlug(tramo.toLowerCase()) : null;
}

// Registra un latido de la persona en la ruta dada. Fuera de una app (el portal) solo deja la ultima app en NULL.
async function registrar(usuario, ruta, ahora = new Date()) {
  const appId = await appDeRuta(ruta);
  if (usuario.ultima_app_id !== appId) await Usuario.update({ ultima_app_id: appId }, { where: { id: usuario.id } });
  if (!appId) return;
  await sequelize.query(
    `INSERT INTO uso_apps (usuario_id, app_id, dia, minutos, ultima)
     VALUES (:usuarioId, :appId, :dia, :minutos, :ahora)
     ON CONFLICT (usuario_id, app_id, dia) DO UPDATE SET
       minutos = uso_apps.minutos + CASE WHEN :ahora - uso_apps.ultima >= make_interval(secs => :separacion) THEN :minutos ELSE 0 END,
       ultima = GREATEST(uso_apps.ultima, :ahora)`,
    { replacements: { usuarioId: usuario.id, appId, dia: diaDe(ahora), minutos: MINUTOS_POR_LATIDO, ahora, separacion: SEPARACION_MINIMA_S } }
  );
}

// Resumen para el panel:
//   personas: por persona y app, la ultima vez que la uso (desde siempre) y los minutos y dias de uso de los ultimos 30 dias.
//   apps: por app, cuantas personas distintas la usaron hoy, en 7 y en 30 dias.
async function resumen(ahora = new Date()) {
  const hoy = diaDe(ahora);
  const hace = (dias) => diaDe(new Date(ahora.getTime() - dias * 24 * 60 * 60 * 1000));
  const desde30 = hace(29);
  const desde7 = hace(6);
  const personas = await sequelize.query(
    `SELECT usuario_id AS "usuarioId", app_id AS "appId", MAX(ultima) AS ultima,
            COALESCE(SUM(minutos) FILTER (WHERE dia >= :desde30), 0)::int AS minutos30,
            COUNT(*) FILTER (WHERE dia >= :desde30)::int AS dias30
     FROM uso_apps GROUP BY usuario_id, app_id`,
    { replacements: { desde30 }, type: QueryTypes.SELECT }
  );
  const apps = await sequelize.query(
    `SELECT app_id AS "appId",
            COUNT(DISTINCT usuario_id) FILTER (WHERE dia = :hoy)::int AS hoy,
            COUNT(DISTINCT usuario_id) FILTER (WHERE dia >= :desde7)::int AS dias7,
            COUNT(DISTINCT usuario_id)::int AS dias30
     FROM uso_apps WHERE dia >= :desde30 GROUP BY app_id`,
    { replacements: { hoy, desde7, desde30 }, type: QueryTypes.SELECT }
  );
  return { personas, apps };
}

module.exports = { registrar, resumen, diaDe, MINUTOS_POR_LATIDO };
