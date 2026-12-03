'use strict';

// 2026-12-03: el bot de actas entra al portal como web app con el nombre "AED Companion" (slug = ruta detras del gateway,
// /companion/). Reemplaza al viejo `actas`, que se quito del catalogo el 2026-11-23 (20261123000000-quitar-app-actas.js) hasta este
// momento. Idempotente; el down solo la borra si nadie tiene acceso a ella.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("INSERT INTO apps (slug, nombre) VALUES ('companion', 'AED Companion') ON CONFLICT (slug) DO NOTHING");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("DELETE FROM apps WHERE slug = 'companion' AND NOT EXISTS (SELECT 1 FROM accesos a WHERE a.app_id = apps.id)");
  },
};
