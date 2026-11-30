'use strict';

// App nueva: Evaluaciones de Contratistas y Proveedores (slug = ruta detras del gateway, /evaluaciones/). Idempotente.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("INSERT INTO apps (slug, nombre) VALUES ('evaluaciones', 'Evaluaciones de Contratistas') ON CONFLICT (slug) DO NOTHING");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("DELETE FROM apps WHERE slug = 'evaluaciones' AND NOT EXISTS (SELECT 1 FROM accesos a WHERE a.app_id = apps.id)");
  },
};
