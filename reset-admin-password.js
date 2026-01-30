#!/usr/bin/env node

/**
 * Password Reset Script for Admin User
 * This will generate a new bcrypt hash and provide SQL to update the database
 */

const bcrypt = require('bcrypt');

const NEW_PASSWORD = 'admin123';
const EMAIL = 'admin@example.com';

console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║  Password Reset for Admin User                          ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

console.log(`Generating hash for password: "${NEW_PASSWORD}"`);
console.log('Please wait...\n');

bcrypt.hash(NEW_PASSWORD, 10, (err, hash) => {
  if (err) {
    console.error('❌ Error:', err);
    return;
  }

  console.log('✅ New hash generated!\n');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('SQL Command (Copy and run in psql):');
  console.log('═══════════════════════════════════════════════════════════\n');
  console.log(`UPDATE "Users" SET password_hash = '${hash}', "updatedAt" = NOW() WHERE email = '${EMAIL}';\n`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Steps:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('1. Copy the SQL command above');
  console.log('2. Open terminal and run: psql -U postgres -d hotel');
  console.log('3. Paste and execute the SQL command');
  console.log('4. Verify: SELECT email, role, isActive FROM "Users" WHERE email = \'admin@example.com\';');
  console.log(`5. Try login with: ${EMAIL} / ${NEW_PASSWORD}`);
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Verify the hash works
  bcrypt.compare(NEW_PASSWORD, hash, (err, result) => {
    if (result) {
      console.log(`✅ Verification: Password "${NEW_PASSWORD}" matches the generated hash\n`);
    } else {
      console.log(`❌ Verification failed\n`);
    }
  });
});