'use strict';

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    // Add OTP fields to Users table
    await queryInterface.addColumn('Users', 'otp', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('Users', 'otpExpiresAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn('Users', 'otpVerified', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
    });

    await queryInterface.addColumn('Users', 'otpAttempts', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });

    // Add OTP fields to Employee table
    await queryInterface.addColumn('Employee', 'otp', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('Employee', 'otpExpiresAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn('Employee', 'otpVerified', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
    });

    await queryInterface.addColumn('Employee', 'otpAttempts', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove OTP fields from Users table
    await queryInterface.removeColumn('Users', 'otp');
    await queryInterface.removeColumn('Users', 'otpExpiresAt');
    await queryInterface.removeColumn('Users', 'otpVerified');
    await queryInterface.removeColumn('Users', 'otpAttempts');

    // Remove OTP fields from Employee table
    await queryInterface.removeColumn('Employee', 'otp');
    await queryInterface.removeColumn('Employee', 'otpExpiresAt');
    await queryInterface.removeColumn('Employee', 'otpVerified');
    await queryInterface.removeColumn('Employee', 'otpAttempts');
  }
};

