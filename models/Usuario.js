const { DataTypes } = require('sequelize')
const sequelize = require('../database')

module.exports = sequelize.define('Usuario', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nome: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: { notEmpty: true }
    },
    email: {
        type: DataTypes.STRING(160),
        allowNull: false,
        unique: true,
        validate: { isEmail: true }
    },
    senha: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { notEmpty: true }
    },
    perfil: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'cliente',
        validate: { isIn: [['administrador', 'cliente']] }
    },
    clienteId: {
        type: DataTypes.INTEGER,
        allowNull: true
    }
}, {
    tableName: 'usuarios',
    underscored: true
})
