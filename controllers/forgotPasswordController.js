import User from "../models/user.js";
import Employee from "../models/employee.js";
import { sendMail } from "../utils/smtpconfig.js";
import { generateOTP, storeOTP, verifyOTP, isOTPVerified, deleteOTP } from "../utils/otpHelper.js";
import bcrypt from "bcryptjs";

// Request password reset for User
export const requestPasswordResetUser = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        error: "No user found with this email address.",
      });
    }

    // Generate and store OTP
    const otp = generateOTP();
    await storeOTP(email, otp, 'user');

    // Send OTP via email
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background:#f8f8f8; padding:30px; margin:0;">
        <div style="max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <div style="display:flex; align-items:center; background:#0bb197; padding:18px 24px;">
            <a href="https://happileehotelfolio.com" style="display:inline-block;">
              <img src="https://happileehotelfolio.com/favicon.ico" alt="Hotel Logo"
                   style="height:42px; vertical-align:middle;" />
            </a>
            <span style="margin-left:16px;">
              <h2 style="color:#fff; margin:0; font-size:1.5em;">Password Reset Request</h2>
            </span>
          </div>
          <div style="padding:32px 24px 24px 24px; color:#333;">
            <p style="font-size:16px; margin:0 0 16px 0;">Hello ${user.name},</p>
            <p style="font-size:16px;">
              You have requested to reset your password. Please use the following OTP to verify your identity:
            </p>
            <div style="margin:24px 0; background:#f5f5f5; padding:20px; border-radius:6px; text-align:center;">
              <p style="margin:0; color:#000; font-size:32px; font-weight:bold; letter-spacing:4px;">${otp}</p>
            </div>
            <p style="font-size:15px; color:#666;">
              This OTP will expire in 10 minutes. If you didn't request this, please ignore this email.
            </p>
            <p style="font-size:15px; margin:18px 0 30px 0;">
              For any assistance, contact us at
              <a href="mailto:Support@happileehotelfolio.com" style="color:#0bb197; text-decoration:none;">Support@happileehotelfolio.com</a>.
            </p>
          </div>
          <div style="background:#0bb197; text-align:center; padding:15px;">
            <p style="color:#fff; font-size:14px; margin:0;">© ${new Date().getFullYear()} Happilee Hotel Folio. All Rights Reserved.</p>
          </div>
        </div>
      </div>
    `;

    await sendMail({
      to: email,
      subject: "Password Reset OTP - Happilee Hotel Folio",
      html: htmlContent,
    });

    res.status(200).json({
      success: true,
      message: "OTP has been sent to your email address",
    });
  } catch (error) {
    console.error("Error in requestPasswordResetUser:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

// Request password reset for Employee
export const requestPasswordResetEmployee = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const employee = await Employee.findOne({ where: { email } });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
        error: "No employee found with this email address.",
      });
    }

    // Generate and store OTP
    const otp = generateOTP();
    await storeOTP(email, otp, 'employee');

    // Send OTP via email
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background:#f8f8f8; padding:30px; margin:0;">
        <div style="max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <div style="display:flex; align-items:center; background:#0bb197; padding:18px 24px;">
            <a href="https://happileehotelfolio.com" style="display:inline-block;">
              <img src="https://happileehotelfolio.com/favicon.ico" alt="Hotel Logo"
                   style="height:42px; vertical-align:middle;" />
            </a>
            <span style="margin-left:16px;">
              <h2 style="color:#fff; margin:0; font-size:1.5em;">Password Reset Request</h2>
            </span>
          </div>
          <div style="padding:32px 24px 24px 24px; color:#333;">
            <p style="font-size:16px; margin:0 0 16px 0;">Hello ${employee.EmployeeName},</p>
            <p style="font-size:16px;">
              You have requested to reset your password. Please use the following OTP to verify your identity:
            </p>
            <div style="margin:24px 0; background:#f5f5f5; padding:20px; border-radius:6px; text-align:center;">
              <p style="margin:0; color:#000; font-size:32px; font-weight:bold; letter-spacing:4px;">${otp}</p>
            </div>
            <p style="font-size:15px; color:#666;">
              This OTP will expire in 10 minutes. If you didn't request this, please ignore this email.
            </p>
            <p style="font-size:15px; margin:18px 0 30px 0;">
              For any assistance, contact us at
              <a href="mailto:Support@happileehotelfolio.com" style="color:#0bb197; text-decoration:none;">Support@happileehotelfolio.com</a>.
            </p>
          </div>
          <div style="background:#0bb197; text-align:center; padding:15px;">
            <p style="color:#fff; font-size:14px; margin:0;">© ${new Date().getFullYear()} Happilee Hotel Folio. All Rights Reserved.</p>
          </div>
        </div>
      </div>
    `;

    await sendMail({
      to: email,
      subject: "Password Reset OTP - Happilee Hotel Folio",
      html: htmlContent,
    });

    res.status(200).json({
      success: true,
      message: "OTP has been sent to your email address",
    });
  } catch (error) {
    console.error("Error in requestPasswordResetEmployee:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

// Verify OTP for User
export const verifyOTPUser = async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const verification = await verifyOTP(email, otp, 'user');

    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        message: verification.message,
      });
    }

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("Error in verifyOTPUser:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

// Verify OTP for Employee
export const verifyOTPEmployee = async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const employee = await Employee.findOne({ where: { email } });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const verification = await verifyOTP(email, otp, 'employee');

    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        message: verification.message,
      });
    }

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("Error in verifyOTPEmployee:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

// Reset password for User
export const resetPasswordUser = async (req, res) => {
  const { email, password, confirmPassword } = req.body;

  try {
    if (!email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and confirm password are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    // Check if OTP is verified
    const isVerified = await isOTPVerified(email, 'user');
    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "OTP not verified. Please verify OTP first",
      });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update password
    user.password_hash = hashedPassword;
    await user.save();

    // Delete OTP after successful password reset
    await deleteOTP(email, 'user');

    res.status(200).json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    console.error("Error in resetPasswordUser:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

// Reset password for Employee
export const resetPasswordEmployee = async (req, res) => {
  const { email, password, confirmPassword } = req.body;

  try {
    if (!email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and confirm password are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    // Check if OTP is verified
    const isVerified = await isOTPVerified(email, 'employee');
    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "OTP not verified. Please verify OTP first",
      });
    }

    const employee = await Employee.findOne({ where: { email } });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // For employees, we'll store the password as plain text for now
    // (since the login doesn't verify hashed passwords yet)
    // Update password
    employee.password = password;
    await employee.save();

    // Delete OTP after successful password reset
    await deleteOTP(email, 'employee');

    res.status(200).json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    console.error("Error in resetPasswordEmployee:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

