'use strict';

// Uso de cada app: el latido de actividad (gateway/public/actividad.js) dice en que app esta la persona. Se guarda una fila
// por persona, app y dia (hora de Colombia) con los minutos de uso y la ultima vez, y en usuarios la app del ultimo latido
// (NULL = el portal), para mostrar "En linea en Cartera".
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('uso_apps', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      usuario_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'usuarios', key: 'id' }, onDelete: 'CASCADE' },
      app_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'apps', key: 'id' }, onDelete: 'CASCADE' },
      dia: { type: Sequelize.DATEONLY, allowNull: false },
      minutos: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      ultima: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('uso_apps', ['usuario_id', 'app_id', 'dia'], { unique: true, name: 'uso_apps_usuario_app_dia' });
    await queryInterface.addIndex('uso_apps', ['dia'], { name: 'uso_apps_dia' });
    await queryInterface.addColumn('usuarios', 'ultima_app_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'apps', key: 'id' },
      onDelete: 'SET NULL',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('usuarios', 'ultima_app_id');
    await queryInterface.dropTable('uso_apps');
  },
};
