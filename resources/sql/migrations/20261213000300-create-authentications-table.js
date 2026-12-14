'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('authentications', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
      },
      userId: {
        allowNull: false,
        type: Sequelize.UUID,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      method: {
        allowNull: false,
        type: Sequelize.ENUM('email-password'),
        defaultValue: 'email-password',
      },
      passwordHash: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      isPasswordExpired: {
        allowNull: false,
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      verifiedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
      blockedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
      resetTokenHash: {
        allowNull: true,
        type: Sequelize.STRING,
      },
      resetTokenExpiresAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
      passwordChangedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      deletedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('authentications');
  },
};
