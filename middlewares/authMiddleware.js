import jwt from "jsonwebtoken";
import Users from "../models/user.js";
import Employee from "../models/employee.js";
import Hotel from '../models/hotel.js'
import { Op } from "sequelize";

export const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let user;
    if (decoded.role === "USER" || decoded.role === "ADMIN") {
      user = await Users.findByPk(decoded.id);
      req.hotelId = user.hotel_id; // Standardize hotel_id for Users and Admins
    } else if (decoded.role === "EMPLOYEE") {
      user = await Employee.findByPk(decoded.id, {
        include: [
          {
            model: Hotel,
            attributes: ["hotel_id"],
          },
        ],
      });
      req.hotelId = user.hotel_id; // Standardize hotel_id for Employees
    } else if (decoded.role === "HOTEL_ADMIN") {
      user = await Users.findByPk(decoded.id);
      console.log("Fetched User for HOTEL_ADMIN:", user); // Log the user object
      req.hotelId = user.hotel_id; // Set hotel_id for HOTEL_ADMIN
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    req.user = user;
    req.userRole = decoded.role; // Store role for later use
    res.locals.hotelId = req.hotelId; // Store hotelId for response
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
      error: error.message,
    });
  }
};

export const isAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN"   ) {
    if (req.user.role !== "SUBADMIN"   ) {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }
  }
  next();
};

export const isHotelEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({
      where: {
        EmployeeID: req.user.id,
        role: {
          [Op.in]: ["RECEPTIONIST", "MANAGER", "HOUSEKEEPER"],
        },
      },
      include: [
        {
          model: Hotel,
          as: "Hotels",
        },
      ],
    });

    if (!employee) {
      return res.status(403).json({
        success: false,
        message: "Hotel employee access required",
      });
    }

    // Store both user and employee data
    req.employee = employee;
    req.employeeId = employee.EmployeeID;
    req.hotelId = employee.hotel_id;
    next();
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Error verifying employee role",
    });
  }
};
