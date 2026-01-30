export default {
  up: async (queryInterface, Sequelize) => {
    // Check and add "Users_created_by_fkey" constraint
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'Users_created_by_fkey'
        ) THEN
          ALTER TABLE "Users"
          ADD CONSTRAINT "Users_created_by_fkey"
          FOREIGN KEY ("created_by") REFERENCES "Users" ("id")
          ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    // Check and add "Users_updated_by_fkey" constraint
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'Users_updated_by_fkey'
        ) THEN
          ALTER TABLE "Users"
          ADD CONSTRAINT "Users_updated_by_fkey"
          FOREIGN KEY ("updated_by") REFERENCES "Users" ("id")
          ON DELETE SET NULL;
        END IF;
      END $$;
    `);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeConstraint('Users', 'Users_created_by_fkey');
    await queryInterface.removeConstraint('Users', 'Users_updated_by_fkey');
  },
};
