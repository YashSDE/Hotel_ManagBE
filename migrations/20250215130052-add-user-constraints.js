export default {
  up: async (queryInterface, Sequelize) => {
    // Add constraint for "Users.created_by"
    await queryInterface.addConstraint('Users', {
      fields: ['created_by'],
      type: 'foreign key',
      name: 'Users_created_by_fkey',
      references: {
        table: 'Users',
        field: 'id',
      },
      onDelete: 'SET NULL',
    });

    // Add constraint for "Users.updated_by"
    await queryInterface.addConstraint('Users', {
      fields: ['updated_by'],
      type: 'foreign key',
      name: 'Users_updated_by_fkey',
      references: {
        table: 'Users',
        field: 'id',
      },
      onDelete: 'SET NULL',
    });

    // Add constraint for "hotels.createdBy"
    await queryInterface.addConstraint('hotels', {
      fields: ['createdBy'],
      type: 'foreign key',
      name: 'hotels_createdBy_fkey',
      references: {
        table: 'Users',
        field: 'id',
      },
      onDelete: 'SET NULL',
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove "Users_created_by_fkey" constraint if it exists
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'Users_created_by_fkey'
        ) THEN
          ALTER TABLE "Users" DROP CONSTRAINT "Users_created_by_fkey";
        END IF;
      END $$;
    `);

    // Remove "Users_updated_by_fkey" constraint if it exists
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'Users_updated_by_fkey'
        ) THEN
          ALTER TABLE "Users" DROP CONSTRAINT "Users_updated_by_fkey";
        END IF;
      END $$;
    `);

    // Remove "hotels_createdBy_fkey" constraint if it exists
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'hotels_createdBy_fkey'
        ) THEN
          ALTER TABLE "hotels" DROP CONSTRAINT "hotels_createdBy_fkey";
        END IF;
      END $$;
    `);
  },
};
