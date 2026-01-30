#!/usr/bin/env node

/**
 * Direct Backend Login Test
 * This script tests your backend login endpoint directly
 */

const axios = require('axios');

const API_URL = 'http://localhost:8001/api/users/login';
const TEST_CREDENTIALS = {
  email: 'admin@example.com',
  password: 'admin123'
};

console.log('\n🔍 Testing Backend Login Endpoint\n');
console.log('URL:', API_URL);
console.log('Credentials:', JSON.stringify(TEST_CREDENTIALS, null, 2));
console.log('\n' + '='.repeat(60) + '\n');

async function testLogin() {
  try {
    console.log('📤 Sending POST request...\n');
    
    const response = await axios.post(API_URL, TEST_CREDENTIALS, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ SUCCESS! Backend is working!\n');
    console.log('Status:', response.status);
    console.log('Response Data:', JSON.stringify(response.data, null, 2));
    
    if (response.data.token) {
      console.log('\n🎉 Token received! Login is working correctly.');
      console.log('Token (first 30 chars):', response.data.token.substring(0, 30) + '...');
    }
    
  } catch (error) {
    console.log('❌ LOGIN FAILED!\n');
    
    if (error.response) {
      console.log('Status Code:', error.response.status);
      console.log('Status Text:', error.response.statusText);
      console.log('\n📋 Error Response from Backend:');
      console.log(JSON.stringify(error.response.data, null, 2));
      
      console.log('\n' + '='.repeat(60));
      console.log('🔍 DIAGNOSIS:');
      console.log('='.repeat(60));
      
      if (error.response.status === 400) {
        console.log('\n⚠️  400 Bad Request - Possible causes:');
        console.log('   1. Wrong password');
        console.log('   2. Backend validation error');
        console.log('   3. Email not found');
        console.log('\n💡 The error message above should tell you exactly what\'s wrong.');
      } else if (error.response.status === 403) {
        console.log('\n⚠️  403 Forbidden - Account is disabled');
      } else if (error.response.status === 404) {
        console.log('\n⚠️  404 Not Found - Login endpoint not found or user doesn\'t exist');
      } else if (error.response.status === 500) {
        console.log('\n⚠️  500 Server Error - Backend has an internal error');
      }
      
    } else if (error.request) {
      console.log('❌ No response from backend!');
      console.log('Is your backend server running on port 8001?');
      console.log('\nTry: npm start (in your backend folder)');
    } else {
      console.log('❌ Request setup error:', error.message);
    }
  }
}

testLogin();