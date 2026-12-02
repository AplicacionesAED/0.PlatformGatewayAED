'use strict';

// 2026-12-02: el nombre visible de la app `solicitudes` pasa de "Solicitudes de Contratación" a "Contrataciones" (ya no es solo
// solicitudes: también terceros y evaluaciones de contratistas). Lo ven el panel de administración, el login ("Para abrir ...") y la
// auditoría. El slug y la ruta /solicitudes/ no cambian. Solo toca la fila si sigue con el nombre sembrado, por si alguien la renombró a mano.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("UPDATE apps SET nombre = 'Contrataciones' WHERE slug = 'solicitudes' AND nombre = 'Solicitudes de Contratación'");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("UPDATE apps SET nombre = 'Solicitudes de Contratación' WHERE slug = 'solicitudes' AND nombre = 'Contrataciones'");
  },
};
