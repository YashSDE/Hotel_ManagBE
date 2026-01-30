#!/usr/bin/env node

/**
 * Password Hash Generator for Admin User
 * 
 * This script generates a bcrypt hash for the admin password
 * and provides the SQL command to update the database.
 * 
 * Usage:
 *   node generate-password-hash.js
 */

const bcrypt = require('bcrypt');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('\n=== Admin Password Hash Generator ===\n');

rl.question('Enter the password you want to set for admin@example.com (default: admin123): ', (password) => {
  const finalPassword = password || 'admin123';
  
  console.log(`\nGenerating hash for password: "${finalPassword}"`);
  console.log('Please wait...\n');

  bcrypt.hash(finalPassword, 10, (err, hash) => {
    if (err) {
      console.error('❌ Error generating hash:', err);
      rl.close();
      return;
    }

    console.log('✅ Hash generated successfully!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Password Hash:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(hash);
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('SQL Update Command:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`UPDATE "Users" SET password_hash = '${hash}', "updatedAt" = NOW() WHERE email = 'admin@example.com';`);
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\nInstructions:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('1. Copy the SQL command above');
    console.log('2. Connect to your PostgreSQL database');
    console.log('3. Run: psql -U your_user -d hotel');
    console.log('4. Paste and execute the SQL command');
    console.log('5. Verify with: SELECT email, role FROM "Users" WHERE email = \'admin@example.com\';');
    console.log(`6. Login with email: admin@example.com and password: ${finalPassword}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Verify the hash works
    bcrypt.compare(finalPassword, hash, (err, result) => {
      if (err) {
        console.error('❌ Error verifying hash:', err);
      } else {
        console.log(`✅ Verification: Password "${finalPassword}" ${result ? 'MATCHES' : 'DOES NOT MATCH'} the generated hash\n`);
      }
      rl.close();
    });
  });
});