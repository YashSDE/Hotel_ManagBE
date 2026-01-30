import User from "../models/user.js";
import Employee from "../models/employee.js";

// Generate 6-digit OTP
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Store OTP with expiration (10 minutes) in database
export const storeOTP = async (email, otp, userType = 'user') => {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
  
  if (userType === 'user') {
    const user = await User.findOne({ where: { email } });
    if (user) {
      await user.update({
        otp,
        otpExpiresAt: expiresAt,
        otpVerified: false,
        otpAttempts: 0,
      });
    }
  } else if (userType === 'employee') {
    const employee = await Employee.findOne({ where: { email } });
    if (employee) {
      await employee.update({
        otp,
        otpExpiresAt: expiresAt,
        otpVerified: false,
        otpAttempts: 0,
      });
    }
  }
  
  return otp;
};

// Verify OTP
export const verifyOTP = async (email, otp, userType = 'user') => {
  let userRecord;
  
  if (userType === 'user') {
    userRecord = await User.findOne({ where: { email } });
  } else if (userType === 'employee') {
    userRecord = await Employee.findOne({ where: { email } });
  }
  
  if (!userRecord || !userRecord.otp) {
    return { valid: false, message: 'OTP not found or expired' };
  }
  
  // Check if OTP has expired FIRST (before checking attempts or OTP match)
  if (new Date() > new Date(userRecord.otpExpiresAt)) {
    // Clear expired OTP
    await userRecord.update({
      otp: null,
      otpExpiresAt: null,
      otpVerified: false,
      otpAttempts: 0,
    });
    return { valid: false, message: 'OTP has expired' };
  }
  
  // Check if maximum attempts exceeded (but don't clear OTP yet if it's still valid)
  const maxAttempts = 5;
  if (userRecord.otpAttempts >= maxAttempts) {
    // Don't clear OTP if it hasn't expired yet - let user try again if they request new OTP
    return { valid: false, message: 'Maximum attempts exceeded. Please request a new OTP' };
  }
  
  // Verify OTP FIRST (before incrementing attempts)
  if (userRecord.otp !== otp) {
    // Only increment attempts if OTP is wrong
    const newAttempts = userRecord.otpAttempts + 1;
    await userRecord.update({
      otpAttempts: newAttempts,
    });
    
    // If this was the last attempt, clear the OTP
    if (newAttempts >= maxAttempts) {
      await userRecord.update({
        otp: null,
        otpExpiresAt: null,
        otpVerified: false,
        otpAttempts: 0,
      });
      return { valid: false, message: 'Maximum attempts exceeded. Please request a new OTP' };
    }
    
    return { valid: false, message: 'Invalid OTP' };
  }
  
  // OTP is correct - mark as verified (don't delete yet, will be used for password reset)
  await userRecord.update({
    otpVerified: true,
  });
  
  return { valid: true, message: 'OTP verified successfully' };
};

// Check if OTP is verified
export const isOTPVerified = async (email, userType = 'user') => {
  let userRecord;
  
  if (userType === 'user') {
    userRecord = await User.findOne({ where: { email } });
  } else if (userType === 'employee') {
    userRecord = await Employee.findOne({ where: { email } });
  }
  
  if (!userRecord || !userRecord.otpVerified || !userRecord.otp) {
    return false;
  }
  
  // Check if verification is still valid (30 minutes total from OTP creation)
  const verificationExpiry = new Date(userRecord.otpExpiresAt.getTime() + 20 * 60 * 1000); // 20 minutes after OTP expiry
  if (new Date() > verificationExpiry) {
    // Clear expired verification
    await userRecord.update({
      otp: null,
      otpExpiresAt: null,
      otpVerified: false,
      otpAttempts: 0,
    });
    return false;
  }
  
  return true;
};

// Delete OTP after password reset
export const deleteOTP = async (email, userType = 'user') => {
  if (userType === 'user') {
    const user = await User.findOne({ where: { email } });
    if (user) {
      await user.update({
        otp: null,
        otpExpiresAt: null,
        otpVerified: false,
        otpAttempts: 0,
      });
    }
  } else if (userType === 'employee') {
    const employee = await Employee.findOne({ where: { email } });
    if (employee) {
      await employee.update({
        otp: null,
        otpExpiresAt: null,
        otpVerified: false,
        otpAttempts: 0,
      });
    }
  }
};

