'use strict';

// 2026-12-02: la app Evaluaciones de Contratistas (slug `evaluaciones`, registrada en 20261201000000) no sale como app aparte:
// se unificó dentro de Solicitudes de Contratación (slug `solicitudes`), que es la puerta de entrada. Se retira del portal.
// Al borrar la fila de `apps` se van en cascada sus accesos (`accesos`) y su uso (`uso_apps`), y `usuarios.ultima_app_id` queda en
// NULL (ON DELETE SET NULL). Nunca tuvo datos reales. Idempotente.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("DELETE FROM apps WHERE slug = 'evaluaciones'");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("INSERT INTO apps (slug, nombre) VALUES ('evaluaciones', 'Evaluaciones de Contratistas') ON CONFLICT (slug) DO NOTHING");
  },
};
