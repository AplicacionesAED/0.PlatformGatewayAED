'use strict';

// 2026-12-03: en el portal las apps van sin "AED" (todo el portal ya es de AED; el "AED" queda en el título de la pestaña de cada
// app). El nombre visible de `companion` pasa de "AED Companion" a "Companion": lo ven el panel de administración, el login
// ("Para abrir ...") y la auditoría. El slug y la ruta /companion/ no cambian. Solo toca la fila si sigue con el nombre sembrado.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("UPDATE apps SET nombre = 'Companion' WHERE slug = 'companion' AND nombre = 'AED Companion'");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("UPDATE apps SET nombre = 'AED Companion' WHERE slug = 'companion' AND nombre = 'Companion'");
  },
};
