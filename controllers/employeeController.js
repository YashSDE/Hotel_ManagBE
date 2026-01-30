import Employee from "../models/employee.js";
import Salary from "../models/employeeSalary.js";
import Hotel from "../models/hotel.js";
import jwt from "jsonwebtoken";
// const { Op } = require("sequelize");
import bcrypt from "bcrypt";
import { sendMail } from "../utils/smtpconfig.js";




export const generatePassword = (name) => {
  const namePart = name.substring(0, 4); // First 4 characters of EmployeeName
  const randomNumbers = Math.floor(1000 + Math.random() * 9000); // 4 random digits
  return `${namePart}${randomNumbers}`;
};

export const createEmployee = async (req, res) => {
  try {
    const loggedInUserId = req.user.id;

    const hotel = await Hotel.findOne({
      where: { owner_id: loggedInUserId },
    });

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    const {
      EmployeeName,
      role,
      DateOfJoining,
      BasicSalary,
      Allowances,
      Deductions,
      email,
      password,
    } = req.body;


const genratedPassword = generatePassword(EmployeeName)
    

    const newEmployee = await Employee.create({
      EmployeeName,
      role,
      DateOfJoining,
      BasicSalary,
      Allowances,
      Deductions,
      email,
      password: genratedPassword,
      hotel_id: req.hotelId,
      createdBy: loggedInUserId,
      updatedBy: loggedInUserId,
    });


    const htmlContent = `
    <div style="font-family: Arial, sans-serif; background:#f8f8f8; padding:30px; margin:0;">
      <div style="max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <div style="display:flex; align-items:center; background:#0bb197; padding:18px 24px;">
          <a href="https://happileehotelfolio.com" style="display:inline-block;">
            <img src="https://happileehotelfolio.com/favicon.ico" alt="Hotel Logo"
                 style="height:42px; vertical-align:middle;" />
          </a>
          <span style="margin-left:16px;">
            <h2 style="color:#fff; margin:0; font-size:1.5em;">Employee Login Credentials</h2>
          </span>
        </div>
        <div style="padding:32px 24px 24px 24px; color:#333;">
          <p style="font-size:16px; margin:0 0 16px 0;">Hello ${EmployeeName},</p>
          <p style="font-size:16px;">
            Welcome to <strong>${hotel.hotel_name}</strong>! Below are your employee login credentials for accessing your account.
          </p>
          <div style="margin:24px 0; background:#f5f5f5; padding:20px; border-radius:6px;">
            <p style="margin:0 0 12px 0; color:#000;"><strong>Email:</strong> ${email}</p>
            <p style="margin:0; color:#000;"><strong>Password:</strong> ${genratedPassword}</p>
          </div>
          <p style="font-size:15px;">
            Please change your password after logging in for the first time to ensure your account security.
          </p>
          <p style="font-size:15px; margin:18px 0 30px 0;">
            You can log in here:
          </p>
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin-bottom:22px;">
            <tr>
              <td align="center">
                <a href="https://happileehotelfolio.com/login" target="_blank" 
                  style="background:#0bb197; color:#fff; text-decoration:none; padding:14px 32px; border-radius:5px; border:1px solid #0bb197; font-size:16px; font-weight:600; display:inline-block;">
                  Login to Employee Portal
                </a>
              </td>
            </tr>
          </table>
          <p style="font-size:15px;">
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
  
  
    const sendEmail = await sendMail({
      to: email,
      subject: `Employee login credentials for ${hotel.hotel_name}`,
      html: htmlContent,
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: newEmployee,
    });
  } catch (error) {
    console.error("Error creating employee:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllEmployeesByCreatedBy = async (req, res) => {
  const { currentPage = 1, pageSize = 10 } = req.body;
  const { createdBy } = req.body;
  const offset = (currentPage - 1) * pageSize;

  const user = req.user;

  try {
    if (!createdBy) {
      return res.status(400).json({
        message: "createdBy parameter is required",
      });
    }

    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    let whereUser = {};

    if (user.role === "Admin") {
      whereUser = {};
    } else {
      whereUser = { createdBy: user.id };
    }

    // console.log(`Fetching employees created by: ${createdBy}`);

    const employees = await Employee.findAndCountAll({
      limit: parseInt(pageSize),
      offset: parseInt(offset),
      where: {
        ...whereUser,
      },
    });

    const totalPages = Math.ceil(employees.count / pageSize);

    res.status(200).json({
      message: "Employees fetched successfully",
      success: true,
      data: employees.rows,
      pagination: {
        totalRecords: employees.count,
        totalPages,
        currentPage: currentPage,
      },
    });
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while fetching employees",
      error: error.message,
    });
  }
};

export const getEmployeeById = async (req, res) => {
  const { EmployeeID } = req.params;

  try {
    const employee = await Employee.findOne({
      where: { EmployeeID: EmployeeID },
    });

    if (!employee) {
      return res.status(404).json({
        message: `Employee with ID ${EmployeeID} not found`,
      });
    }

    res.status(200).json({
      message: "Employee fetched successfully",
      data: employee,
    });
  } catch (error) {
    console.error("Error fetching employee by ID:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { EmployeeID } = req.params;
    const updateData = { ...req.body };

    // Hash password if it's being updated
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    // Add updatedBy field
    updateData.updatedBy = req.user.id;

    const employee = await Employee.findOne({
      where: {
        EmployeeID,
        hotel_id: req.hotelId,
      },
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    await employee.update(updateData);

    res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      data: employee,
    });
  } catch (error) {
    console.error("Error updating employee:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// login for employee
export const loginEmployee = async (req, res) => {
  const { email, password } = req.body;
  // console.log(email);

  try {
    const employee = await Employee.findOne({
      where: { email },
      include: [
        {
          model: Hotel,
          attributes: ["hotel_id", "hotel_name"],
        },
      ],
    });
    
    if (!employee) {
      // console.log(employee);
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
        error: "Employee not found",
      });
    }

    // Add password verification logic here once you implement password fields
    const token = jwt.sign(
      {
        id: employee.EmployeeID,
        role: "EMPLOYEE", // Include this field
        hotel_id: employee.Hotel?.hotel_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "365d" }
    );
    // console.log(process.env.JWT_SECRET, "ghj");

    const employeeDetails = {
      EmployeeID: employee.EmployeeID,
      EmployeeName: employee.EmployeeName,
      role: employee.role,
      hotel: employee.Hotel,
      email: employee.email,
    };

    res.status(200).json({
      success: true,
      message: "Login successful",
      employeeDetails,
      token,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getAllEmployees = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows: employees } = await Employee.findAndCountAll({
      where: { hotel_id: req.hotelId },
      offset: parseInt(offset),
      limit: parseInt(limit),
      include: [
        {
          model: Hotel,
          attributes: ["hotel_name"],
        },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Employees fetched successfully",
      data: employees,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        pageSize: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
