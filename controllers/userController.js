import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.js"; // Ensure the path is correct
import { Op } from "sequelize";
import dotenv from "dotenv";
import Hotel from "../models/hotel.js";

dotenv.config();

export const registerUser = async (req, res) => {
  const { name, email, mobile, password, role, created_by } = req.body;
  // console.log("USER", req.body);

  try {
    const userExists = await User.findOne({
      where: {
        [Op.or]: [{ email }, { mobile }],
      },
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: `User already registered with this ${
          userExists.email === email ? "email" : "mobile"
        }.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      mobile,
      password_hash: hashedPassword,
      role,
      created_by: created_by,
      updated_by: null,
      isActive:true
    });

    const token = jwt.sign({ id: newUser.id }, process.env.JWT_SECRET, {
      expiresIn: "365d",
    });

    const userDetails = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: newUser.mobile,
      role: newUser.role,
      createdAt: newUser.createdAt,
      updatedAt: newUser.updatedAt,
      hotel_id: newUser.hotel_id,
      // created_by: newUser.created_by,
      // updated_by: newUser.updated_by,
      isActive: newUser.isActive,
    };

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      userDetails,
      token,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      const field = error.fields && Object.keys(error.fields)[0];
      const message =
        field === "mobile"
          ? "Mobile number must be unique."
          : "Email must be unique.";

      res.status(400).json({
        success: false,
        message: "Validation error",
        error: message,
      });
    } else {
      console.error("Unexpected Error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
        error: error.message || "An unexpected error occurred",
      });
    }
  }
};


export const CreateUser = async (req, res) => {
  const { name, email, mobile, password, role, created_by } = req.body;
  // console.log("USER", req.body);
const logUser = req.user.role;

if (logUser !== 'ADMIN'){
 return res.status(201).json({
    success: true,
    message: "Admin access required",
  });
}
  try {
    const userExists = await User.findOne({
      where: {
        [Op.or]: [{ email }, { mobile }],
      },
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: `User already registered with this ${
          userExists.email === email ? "email" : "mobile"
        }.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      mobile,
      password_hash: hashedPassword,
      role,
      created_by: created_by,
      updated_by: null,
    });



    const userDetails = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: newUser.mobile,
      role: newUser.role,
      createdAt: newUser.createdAt,
      updatedAt: newUser.updatedAt,
      hotel_id: newUser.hotel_id,
      // created_by: newUser.created_by,
      // updated_by: newUser.updated_by,
      isActive: newUser.isActive,
    };

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      userDetails,
    
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      const field = error.fields && Object.keys(error.fields)[0];
      const message =
        field === "mobile"
          ? "Mobile number must be unique."
          : "Email must be unique.";

      res.status(400).json({
        success: false,
        message: "Validation error",
        error: message,
      });
    } else {
      console.error("Unexpected Error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
        error: error.message || "An unexpected error occurred",
      });
    }
  }
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email }});

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
        error: "User not found.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account disabled",
        error: "This account has been disabled. Please contact an admin.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
        error: "Incorrect password.",
      });
    }

    const hotel = await Hotel.findOne({where: {owner_id: user.id}});


    const token = jwt.sign(
      {
        id: user.id,
        role: "USER",
        hotel_id: user.hotel_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "15d" }
    );

    const userDetails = {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      hotel_id: user.hotel_id,
      hotel_name: hotel ? hotel.hotel_name : null,
      isActive: user.isActive,
    };

    res.status(200).json({
      success: true,
      message: "Login successful",
      userDetails,
      hotel,
      token,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

export const getUsers = async (req, res) => {
  const { searchQuery, page = 1, limit = 10 } = req.body;
  const offset = (page - 1) * limit;
  let whereClause = {};

  if (searchQuery) {
    whereClause = {
      [Op.or]: [
        { name: { [Op.iLike]: `%${searchQuery}%` } },
        { email: { [Op.iLike]: `%${searchQuery}%` } },
        { mobile: { [Op.iLike]: `%${searchQuery}%` } },
      ],
    };
  }

  whereClause.role = 'SUBADMIN';

  try {
    const users = await User.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: { exclude: ["password_hash"] },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Hotel,
          as: "hotels",
        },
      ]
    });

    if (users.count === 0) {
      return res.status(404).json({
        success: false,
        message: "No users found matching the search criteria",
      });
    }

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      total: users.count,
      pages: Math.ceil(users.count / limit),
      currentPage: parseInt(page),
      users: users.rows,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

export const getUsersByCreatedBy = async (req, res) => {
  const { searchQuery, page = 1, limit = 10, created_by } = req.body;
  const offset = (page - 1) * limit;
  let whereClause = {};

  if (searchQuery) {
    whereClause = {
      [Op.or]: [
        { name: { [Op.iLike]: `%${searchQuery}%` } },
        { email: { [Op.iLike]: `%${searchQuery}%` } },
        { mobile: { [Op.iLike]: `%${searchQuery}%` } },
      ],
    };
  }

  if (created_by) {
    whereClause.created_by = created_by;
  }

  try {
    const users = await User.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: { exclude: ["password_hash"] },
      order: [["createdAt", "DESC"]],
    });

    if (users.count === 0) {
      return res.status(404).json({
        success: false,
        message: "No users found matching the search criteria",
      });
    }

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      total: users.count,
      pages: Math.ceil(users.count / limit),
      currentPage: parseInt(page),
      users: users.rows,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

export const searchUser = async (req, res) => {
  const { searchQuery } = req.query;
  let whereClause = {};

  if (searchQuery) {
    whereClause = {
      [Op.or]: [
        { name: { [Op.iLike]: `%${searchQuery}%` } },
        { email: { [Op.iLike]: `%${searchQuery}%` } },
        { mobile: { [Op.iLike]: `%${searchQuery}%` } },
      ],
    };
  }

  try {
    const users = await User.findAll({
      where: whereClause,
      attributes: { exclude: ["password_hash"] },
    });

    res.status(200).json({
      success: true,
      message: "User search results",
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

export const updateUserProfile = async (req, res) => {
  const { userId, name, email, mobile, password, role, isActive } = req.body;

  try {
    const token = req.headers.authorization.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const updatedBy = decoded.id;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        error: "No user found with the provided ID.",
      });
    }

    if (email && email !== user.email) {
      const emailExists = await User.findOne({ where: { email } });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: "Validation error",
          error: "Email must be unique.",
        });
      }
      user.email = email;
    }

    if (mobile && mobile !== user.mobile) {
      const mobileExists = await User.findOne({ where: { mobile } });
      if (mobileExists) {
        return res.status(400).json({
          success: false,
          message: "Validation error",
          error: "Mobile number must be unique.",
        });
      }
      user.mobile = mobile;
    }

    user.name = name !== undefined ? name : user.name;
    user.role = role !== undefined ? role : user.role;
    user.isActive = isActive !== undefined ? isActive : user.isActive;

    if (password) {
      user.password_hash = await bcrypt.hash(password, 10);
    }

    user.updated_by = updatedBy;

    await user.save();

    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      isActive: user.isActive,
      created_by: user.created_by,
      updated_by: user.updated_by,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      userResponse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};

export const getUserByUserId = async (req, res) => {
  const { id } = req.body;

  try {
    const user = await User.findOne({
      where: { id },
      attributes: { exclude: ["password_hash"] },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      user,
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message || "An unexpected error occurred",
    });
  }
};
