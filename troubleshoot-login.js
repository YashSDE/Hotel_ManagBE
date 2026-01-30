#!/usr/bin/env node

/**
 * Hotel Management System - Login Troubleshooting Script
 * 
 * This script helps diagnose and fix login issues
 */

const axios = require('axios');
const bcrypt = require('bcrypt');

const API_BASE = 'http://localhost:8001/api';
const TEST_EMAIL = 'admin@example.com';
const TEST_PASSWORDS = ['admin123', 'password', 'Admin@123', '123456'];

console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║  Hotel Management System - Login Troubleshooter         ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

// Test 1: Check if backend is running
async function testBackendConnection() {
  console.log('📡 Test 1: Checking backend connection...');
  try {
    const response = await axios.get(`${API_BASE.replace('/api', '')}/`);
    console.log('   ✅ Backend is running');
    return true;
  } catch (error) {
    console.log('   ❌ Backend is NOT running');
    console.log('   → Start your backend server first!');
    return false;
  }
}

// Test 2: Test login endpoint with different passwords
async function testLoginEndpoint() {
  console.log('\n🔐 Test 2: Testing login endpoint...');
  
  for (const password of TEST_PASSWORDS) {
    try {
      console.log(`\n   Testing password: "${password}"`);
      const response = await axios.post(`${API_BASE}/users/login`, {
        email: TEST_EMAIL,
        password: password
      });
      
      if (response.data && response.data.token) {
        console.log(`   ✅ SUCCESS! Password "${password}" works!`);
        console.log(`   Token: ${response.data.token.substring(0, 20)}...`);
        console.log(`   User: ${response.data.userDetails.name}`);
        return { success: true, password };
      }
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message || error.response?.data?.error;
      
      if (status === 400) {
        console.log(`   ❌ Invalid credentials`);
      } else if (status === 403) {
        console.log(`   ❌ Account disabled`);
      } else {
        console.log(`   ❌ Error: ${message || 'Unknown error'}`);
      }
    }
  }
  
  console.log('\n   ⚠️  None of the common passwords worked');
  return { success: false };
}

// Test 3: Generate new password hash
function generateNewPasswordHash(password = 'admin123') {
  console.log('\n🔑 Test 3: Generating new password hash...');
  return new Promise((resolve) => {
    bcrypt.hash(password, 10, (err, hash) => {
      if (err) {
        console.log('   ❌ Error generating hash:', err.message);
        resolve(null);
      } else {
        console.log(`   ✅ Generated hash for password: "${password}"`);
        console.log(`   Hash: ${hash}`);
        resolve(hash);
      }
    });
  });
}

// Main execution
async function main() {
  // Test backend connection
  const backendRunning = await testBackendConnection();
  if (!backendRunning) {
    console.log('\n⚠️  Please start your backend server and run this script again.\n');
    return;
  }

  // Test login with common passwords
  const loginResult = await testLoginEndpoint();
  
  if (loginResult.success) {
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║  ✅ LOGIN WORKING!                                       ║');
    console.log('╚══════════════════════════════════════════════════════════╝');
    console.log(`\n📝 Use these credentials to login:`);
    console.log(`   Email: ${TEST_EMAIL}`);
    console.log(`   Password: ${loginResult.password}\n`);
    return;
  }

  // If login failed, generate new password
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log(' Password Reset Required');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const newPassword = 'admin123';
  const hash = await generateNewPasswordHash(newPassword);
  
  if (hash) {
    console.log('\n📋 SQL Command to update password:');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`UPDATE "Users" SET password_hash = '${hash}', "updatedAt" = NOW() WHERE email = '${TEST_EMAIL}';\n`);
    
    console.log('🔧 Steps to fix:');
    console.log('─────────────────────────────────────────────────────────');
    console.log('1. Copy the SQL command above');
    console.log('2. Connect to PostgreSQL: psql -U postgres -d hotel');
    console.log('3. Paste and run the SQL command');
    console.log('4. Verify: SELECT email, role FROM "Users" WHERE email = \'admin@example.com\';');
    console.log(`5. Login with: ${TEST_EMAIL} / ${newPassword}`);
    console.log('═══════════════════════════════════════════════════════════\n');
  }
}

// Run the script
main().catch(error => {
  console.error('\n❌ Script error:', error.message);
});