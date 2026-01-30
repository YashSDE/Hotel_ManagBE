export default {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addConstraint('hotels', {
      fields: ['createdBy'],
      type: 'foreign key',
      name: 'hotels_createdBy_fkey1',
      references: {
        table: 'Users',
        field: 'id',
      },
      onDelete: 'SET NULL',
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove constraint only if it exists
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'hotels_createdBy_fkey1'
        ) THEN
          ALTER TABLE "hotels" DROP CONSTRAINT "hotels_createdBy_fkey1";
        END IF;
      END $$;
    `);
  },
};
