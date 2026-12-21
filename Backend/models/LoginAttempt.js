const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

module.exports = sequelize.define('LoginAttempt', {
    bucket_hash: {
        type: DataTypes.STRING(64),
        primaryKey: true,
        allowNull: false,
    },
    failure_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
    },
    window_started_at: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
    },
    locked_until: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
    },
}, {
    tableName: 'login_attempts',
    timestamps: false,
});
