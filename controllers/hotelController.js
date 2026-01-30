import { Op } from "sequelize";
import Hotel from "../models/hotel.js";
import User from "../models/user.js";
import Room from "../models/room.js";
import sequelize from "../config/database.js";
import bcrypt from "bcrypt";
import Employee from "../models/employee.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaService from "../models/SpaService.js";
import Guest from "../models/guest.js";
import SpaBilling from "../models/spaBilling.js";
import Customer from "../models/customer.js";
import {
  getCronJobStatus,
  manualHotelDeactivation,
} from "../services/hotelCronService.js";
import { sendMail } from "../utils/smtpconfig.js";

const validateHotelInput = (data) => {
  const errors = [];

  if (!data.hotel_name || data.hotel_name.trim().length < 3) {
    errors.push("Hotel name must be at least 3 characters long");
  }

  if (!data.total_rooms || data.total_rooms < 1) {
    errors.push("Total rooms must be greater than 0");
  }

  if (!data.address || data.address.trim().length < 5) {
    errors.push("Valid address is required");
  }

  if (!data.star_rating || data.star_rating < 1 || data.star_rating > 5) {
    errors.push("Star rating must be between 1 and 5");
  }

  return errors;
};

const validateOwnerInput = (data) => {
  const errors = [];

  if (!data.ownerName || data.ownerName.trim().length < 2) {
    errors.push("Owner name is required");
  }

  if (!data.ownerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.ownerEmail)) {
    errors.push("Valid email address is required");
  }

  if (!data.password || data.password.length < 6) {
    errors.push("Password must be at least 6 characters long");
  }

  if (!data.mobile || !/^\d{10}$/.test(data.mobile)) {
    errors.push("Valid 10-digit mobile number is required");
  }

  return errors;
};

export const registerHotel = async (req, res) => {
  try {
    const {
      hotel_name,
      total_rooms,
      address,
      star_rating,
      ownerName,
      ownerEmail,
      password,
      mobile,
      type,
      gst_number,
      gst_percentage,
    } = req.body;

    // Validate inputs
    const hotelErrors = validateHotelInput({
      hotel_name,
      total_rooms,
      address,
      star_rating,
    });
    const ownerErrors = validateOwnerInput({
      ownerName,
      ownerEmail,
      password,
      mobile,
    });

    const validationErrors = [...hotelErrors, ...ownerErrors];
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validationErrors,
      });
    }

    // Check if email or mobile already exists
    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email: ownerEmail }, { mobile: mobile }],
      },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          existingUser.email === ownerEmail
            ? "Email already registered"
            : "Mobile number already registered",
      });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Create user first
    const user = await User.create({
      name: ownerName,
      email: ownerEmail,
      mobile,
      password_hash,
      role: "HOTEL_ADMIN",
      isActive: false,
    });

    // Create hotel with the new user as owner
    const hotel = await Hotel.create({
      owner_id: user.id,
      hotel_name,
      total_rooms,
      address,
      status: "Pending",
      star_rating,
      hotel_image: req.file ? req.file.path : null,
      isActive: false,
      type,
      gst_number: gst_number || null,
      gst_percentage:
        gst_percentage !== undefined && gst_percentage !== ""
          ? parseFloat(gst_percentage)
          : null,
      createdBy: user.id,
      updatedBy: user.id,
    });

    // Update user with hotel_id
    await User.update(
      {
        hotel_id: hotel.hotel_id,
      },
      {
        where: { id: user.id },
      }
    );

    // Fetch hotel with relationships
    const hotelWithRelations = await Hotel.findOne({
      where: { hotel_id: hotel.hotel_id },
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email", "mobile"],
        },
      ],
    });

    const htmlContent = `
  <div style="font-family: Arial, sans-serif; background:#f8f8f8; padding:30px; margin:0;">
    <div style="max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
      <div style="display:flex; align-items:center; background:#0bb197; padding:18px 24px;">
        <a href="https://happileehotelfolio.com" style="display:inline-block;">
          <img src="https://happileehotelfolio.com/favicon.ico" alt="Hotel Logo" style="height:42px; vertical-align:middle;" />
        </a>
        <span style="margin-left:16px;">
          <h2 style="color:#fff; margin:0; font-size:1.5em;">Registration Successful</h2>
        </span>
      </div>
      <div style="padding:32px 24px 24px 24px; color:#333;">
        <p style="font-size:16px; margin:0 0 16px 0;">
          Dear <strong>${ownerName}</strong>,
        </p>
        <p style="font-size:16px; margin:0 0 16px 0;">
          Congratulations! Your hotel registration has been successfully received. Below are the details of your submitted hotel:
        </p>
        <div style="margin:24px 0; background:#f5f5f5; padding:20px; border-radius:6px;">
          <p style="margin:0 0 8px 0; color:#000;"><strong>Hotel Name:</strong> ${hotel_name}</p>
          <p style="margin:0 0 8px 0; color:#000;"><strong>Total Rooms:</strong> ${total_rooms}</p>
          <p style="margin:0 0 8px 0; color:#000;"><strong>Address:</strong> ${address}</p>
          <p style="margin:0 0 8px 0; color:#000;"><strong>Star Rating:</strong> ${star_rating}</p>
          <p style="margin:0 0 8px 0; color:#000;"><strong>Owner Name:</strong> ${ownerName}</p>
          <p style="margin:0 0 8px 0; color:#000;"><strong>Owner Email:</strong> ${ownerEmail}</p>
          <p style="margin:0; color:#000;"><strong>Password:</strong> ${password}</p>
        </div>
        <p style="font-size:15px; margin-top:20px;">
          Your hotel login is currently <strong>pending approval</strong> by our administrator.<br>
          You will receive a follow-up email once your hotel account is activated. Please wait until approval before trying to log in.
        </p>
        <p style="font-size:15px; margin-top:18px;">
          For any questions or support, contact us at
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
      to: ownerEmail,
      subject: `Registration Successful – Happilee Hotel Folio`,
      html: htmlContent,
    });

    return res.status(201).json({
      success: true,
      message: "Hotel registration request sent for admin approval",
      data: hotelWithRelations,
    });
  } catch (error) {
    console.error("Hotel registration error:", error);

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "A hotel with these details already exists",
        error: error.errors.map((e) => e.message),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error in hotel registration",
      error: error.message,
    });
  }
};

export const adminApproveHotel = async (req, res) => {
  try {
    const { hotel_id } = req.params;
    const admin_id = req.user.id;
    const { status } = req.body;

    // Validate status
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be either 'Approved' or 'Rejected'",
      });
    }

    // Find hotel with owner information
    const hotel = await Hotel.findOne({
      where: { hotel_id },
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "isActive", "name", "email"],
        },
      ],
    });

    if (!hotel) {
      return res.status(404).json({
        success: false,
        message: "Hotel not found",
      });
    }

    // Begin transaction
    const t = await sequelize.transaction();

    try {
      // Update hotel status
      await Hotel.update(
        {
          status: status,
          isActive: status === "Approved",
          approval_date: status === "Approved" ? new Date() : null,
          updatedBy: admin_id,
        },
        {
          where: { hotel_id: hotel.hotel_id },
          transaction: t,
        }
      );

      // Update owner's active status based on hotel approval
      await User.update(
        {
          isActive: status === "Approved",
          updatedBy: admin_id,
        },
        {
          where: { id: hotel.owner_id },
          transaction: t,
        }
      );

      await t.commit();

      // Fetch updated hotel data with relationships
      const updatedHotel = await Hotel.findOne({
        where: { hotel_id },
        include: [
          {
            model: User,
            as: "owner",
            attributes: ["id", "name", "email", "isActive"],
          },
          {
            model: User,
            as: "updater",
            attributes: ["id", "name"],
          },
        ],
      });

      let subject;

      if (status === "Approved") {
        subject =
          "Your Hotel Registration Has Been Approved – Happilee Hotel Folio";
      } else {
        subject =
          "Your Hotel Registration Has Been Rejected – Happilee Hotel Folio";
      }

      const htmlContent = `
  <div style="font-family: Arial, sans-serif; background:#f8f8f8; padding:30px; margin:0;">
    <div style="max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
      <div style="display:flex; align-items:center; background:#0bb197; padding:18px 24px;">
        <a href="https://happileehotelfolio.com" style="display:inline-block;">
          <img src="https://happileehotelfolio.com/favicon.ico" alt="Hotel Logo" style="height:42px; vertical-align:middle;" />
        </a>
        <span style="margin-left:16px;">
          <h2 style="color:#fff; margin:0; font-size:1.5em;">Hotel Registration Status</h2>
        </span>
      </div>
      <div style="padding:32px 24px 24px 24px; color:#333;">
        <p style="font-size:16px;">
          Dear Hotel Owner,
        </p>
        ${
          status === "Approved"
            ? `
              <p style="font-size:16px; color:#0bb197; margin-bottom:16px;">
                Congratulations! Your hotel registration has been <strong>approved</strong> by our admin team.
              </p>
              <p style="font-size:15px; margin-bottom:24px;">
                You may now log in using your credentials to access your dashboard and manage your hotel profile on Happilee Hotel Folio.
              </p>
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin-bottom:22px;">
                <tr>
                  <td align="center">
                    <a href="https://happileehotelfolio.com/login" target="_blank" 
                      style="background:#0bb197; color:#fff; text-decoration:none; padding:14px 32px; border-radius:5px; border:1px solid #0bb197; font-size:16px; font-weight:600; display:inline-block;">
                      Login to Hotel Dashboard
                    </a>
                  </td>
                </tr>
              </table>
            `
            : `
              <p style="font-size:16px; color:#C0392B; margin-bottom:16px;">
                We regret to inform you that your hotel registration has been <strong>rejected</strong> after review by our admin team.
              </p>
              <p style="font-size:15px; margin-bottom:24px;">
                If you would like more information or would like to re-submit your registration, please reach out to our support team.
              </p>
            `
        }
        <p style="font-size:15px;">
          For any queries or further assistance, contact us at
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
        to: updatedHotel.owner.email,
        subject: subject,
        html: htmlContent,
      });
      return res.status(200).json({
        success: true,
        message: `Hotel ${status.toLowerCase()} successfully`,
        data: updatedHotel,
      });
    } catch (error) {
      await t.rollback();
      throw error;
    }
  } catch (error) {
    console.error("Hotel approval error:", error);
    return res.status(500).json({
      success: false,
      message: "Error in hotel approval process",
      error: error.message,
    });
  }
};

export const getAllHotels = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;
    const { count, rows: hotels } = await Hotel.findAndCountAll({
      offset: parseInt(offset, 10),
      limit: parseInt(limit, 10),
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email"],
          required: false,
        },
      ],
      // where: {
      //   isActive: true
      // }
    });
    res.status(200).json({
      message: "Hotels fetched successfully",
      data: hotels,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page, 10),
        pageSize: parseInt(limit, 10),
      },
    });
  } catch (error) {
    console.error("Error fetching hotels:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getHotelsPending = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;
    const { count, rows: hotels } = await Hotel.findAndCountAll({
      offset: parseInt(offset, 10),
      limit: parseInt(limit, 10),
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email"],
          required: false,
        },
      ],
      where: {
        isActive: false,
        status: "Pending", // Add this condition to filter pending hotels
      },
    });

    res.status(200).json({
      message: "Pending hotels fetched successfully",
      data: hotels,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page, 10),
        pageSize: parseInt(limit, 10),
      },
    });
  } catch (error) {
    console.error("Error fetching pending hotels:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateHotel = async (req, res) => {
  try {
    // const { id } = req.params;
    const hotel_id = req.params.id;
    const { hotel_name, total_rooms, address, star_rating } = req.body;
    const hotel_image = req.files && req.files[0] ? req.files[0].path : null;

    if (!hotel_id) {
      return res.status(400).json({ message: "Hotel ID is required" });
    }

    const hotel = await Hotel.findByPk(hotel_id);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    await hotel.update({
      hotel_name: hotel_name ?? hotel.hotel_name,
      total_rooms: total_rooms ?? hotel.total_rooms,
      address: address ?? hotel.address,
      star_rating: star_rating ?? hotel.star_rating,
      hotel_image: hotel_image ?? hotel.hotel_image,
    });

    res.status(200).json({
      message: "Hotel updated successfully",
      data: hotel.toJSON(),
    });
  } catch (error) {
    console.error("Error updating hotel:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getHotelById = async (req, res) => {
  const { id } = req.body;

  try {
    const hotel = await Hotel.findByPk(id, {
      include: [
        { model: User, as: "owner", attributes: ["name", "email"] },
        { model: User, as: "creator", attributes: ["name", "email"] },
        { model: User, as: "updater", attributes: ["name", "email"] },
      ],
    });

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    res.status(200).json({
      message: "Hotel retrieved successfully",
      data: hotel,
    });
  } catch (error) {
    console.error("Error fetching hotel:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const deleteHotel = async (req, res) => {
  const { hotel_id } = req.params;

  try {
    const hotel = await Hotel.findByPk(hotel_id);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    hotel.isActive = false;

    await hotel.save();

    res.status(200).json({
      message: "Hotel marked as inactive successfully",
      data: hotel.toJSON(),
    });
  } catch (error) {
    console.error("Error deleting hotel:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getHotelsApproved = async (req, res) => {
  const { page = 1, limit = 10, searchQuery } = req.query;

  try {
    const offset = (page - 1) * limit;

    // Build dynamic WHERE condition
    const whereCondition = {
      isActive: true,
      status: "Approved",
    };

    if (searchQuery) {
      whereCondition.hotel_name = {
        [Op.iLike]: `%${searchQuery}%`, // Case-insensitive LIKE search (PostgreSQL)
      };
    }

    const { count, rows: hotels } = await Hotel.findAndCountAll({
      offset: parseInt(offset, 10),
      limit: parseInt(limit, 10),
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email"],
          required: false,
        },
      ],
      where: whereCondition,
    });

    // Calculate days remaining for each hotel
    const hotelsWithDaysRemaining = hotels.map((hotel) => {
      const hotelData = hotel.toJSON();

      if (hotelData.approval_date) {
        const approvalDate = new Date(hotelData.approval_date);
        const today = new Date();
        const daysSinceApproval = Math.floor(
          (today - approvalDate) / (1000 * 60 * 60 * 24)
        );
        const daysRemaining = Math.max(0, 365 - daysSinceApproval);

        hotelData.days_since_approval = daysSinceApproval;
        hotelData.days_remaining = daysRemaining;
        hotelData.expires_on = new Date(
          approvalDate.getTime() + 365 * 24 * 60 * 60 * 1000
        );
      } else {
        hotelData.days_since_approval = null;
        hotelData.days_remaining = null;
        hotelData.expires_on = null;
      }

      return hotelData;
    });

    res.status(200).json({
      message: "Approved hotels fetched successfully",
      data: hotelsWithDaysRemaining,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page, 10),
        pageSize: parseInt(limit, 10),
      },
    });
  } catch (error) {
    console.error("Error fetching approved hotels:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getHotelsRejected = async (req, res) => {
  const { page = 1, limit = 10, searchQuery } = req.query;

  try {
    const offset = (page - 1) * limit;

    // Build dynamic WHERE condition
    const whereCondition = {
      isActive: false,
      status: "Rejected",
    };

    if (searchQuery) {
      whereCondition.hotel_name = {
        [Op.iLike]: `%${searchQuery}%`, // Use Op.like for MySQL
      };
    }

    const { count, rows: hotels } = await Hotel.findAndCountAll({
      offset: parseInt(offset, 10),
      limit: parseInt(limit, 10),
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email"],
          required: false,
        },
      ],
      where: whereCondition,
    });

    res.status(200).json({
      message: "Rejected hotels fetched successfully",
      data: hotels,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page, 10),
        pageSize: parseInt(limit, 10),
      },
    });
  } catch (error) {
    console.error("Error fetching rejected hotels:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// export const getHotelsApproved = async (req, res) => {
//   const { page = 1, limit = 10 ,searchQuery} = req.query;

//   try {
//     const offset = (page - 1) * limit;
//     const { count, rows: hotels } = await Hotel.findAndCountAll({
//       offset: parseInt(offset, 10),
//       limit: parseInt(limit, 10),
//       order: [["createdAt", "DESC"]],
//       include: [
//         {
//           model: User,
//           as: "owner",
//           attributes: ["id", "name", "email"],
//           required: false,
//         },
//       ],
//       where: {
//         isActive: true,
//         status: "Approved",
//       },
//     });

//     // Calculate days remaining for each hotel
//     const hotelsWithDaysRemaining = hotels.map(hotel => {
//       const hotelData = hotel.toJSON();

//       if (hotelData.approval_date) {
//         const approvalDate = new Date(hotelData.approval_date);
//         const today = new Date();
//         const daysSinceApproval = Math.floor((today - approvalDate) / (1000 * 60 * 60 * 24));
//         const daysRemaining = Math.max(0, 365 - daysSinceApproval);

//         hotelData.days_since_approval = daysSinceApproval;
//         hotelData.days_remaining = daysRemaining;
//         hotelData.expires_on = new Date(approvalDate.getTime() + (365 * 24 * 60 * 60 * 1000));
//       } else {
//         hotelData.days_since_approval = null;
//         hotelData.days_remaining = null;
//         hotelData.expires_on = null;
//       }

//       return hotelData;
//     });

//     res.status(200).json({
//       message: "Approved hotels fetched successfully",
//       data: hotelsWithDaysRemaining,
//       pagination: {
//         totalItems: count,
//         totalPages: Math.ceil(count / limit),
//         currentPage: parseInt(page, 10),
//         pageSize: parseInt(limit, 10),
//       },
//     });
//   } catch (error) {
//     console.error("Error fetching approved hotels:", error);
//     res.status(500).json({ message: "Internal Server Error" });
//   }
// };

// export const getHotelsRejected = async (req, res) => {
//   const { page = 1, limit = 10 } = req.query;

//   try {
//     const offset = (page - 1) * limit;
//     const { count, rows: hotels } = await Hotel.findAndCountAll({
//       offset: parseInt(offset, 10),
//       limit: parseInt(limit, 10),
//       order: [["createdAt", "DESC"]],
//       include: [
//         {
//           model: User,
//           as: "owner",
//           attributes: ["id", "name", "email"],
//           required: false,
//         },
//       ],
//       where: {
//         isActive: false,
//         status: "Rejected",
//       },
//     });

//     res.status(200).json({
//       message: "Rejected hotels fetched successfully",
//       data: hotels,
//       pagination: {
//         totalItems: count,
//         totalPages: Math.ceil(count / limit),
//         currentPage: parseInt(page, 10),
//         pageSize: parseInt(limit, 10),
//       },
//     });
//   } catch (error) {
//     console.error("Error fetching rejected hotels:", error);
//     res.status(500).json({ message: "Internal Server Error" });
//   }
// };

export const hotelByIdinfo = async (req, res) => {
  try {
    const { id } = req.params;

    const hotel = await Hotel.findOne({
      where: { hotel_id: id },
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email", "mobile"],
        },
        {
          model: Room,
          attributes: [
            "room_id",
            "room_number",
            "room_type",
            "ac_no_ac",
            "roomstatus",
          ],
        },
        {
          model: Employee,
          as: "employees",
          attributes: [
            "EmployeeID",
            "EmployeeName",
            "role",
            "DateOfJoining",
            "email",
            "BasicSalary",
          ],
        },
        {
          model: SpaAppointment,
          as: "appointments",
          attributes: [
            "id",
            "mobile_number",
            "name",
            "therapist_name",
            "appointment_time",
            "service_id",
            "hotel_id",
            "guest_id",
            "status",
            "created_by",
            "updated_by",
            "createdAt",
            "updatedAt",
          ],
          include: [
            {
              model: SpaService,
              attributes: [
                "id",
                "service_name",
                "price",
                "duration",
                "created_by",
                "updated_by",
                "hotel_id",
                "createdAt",
                "updatedAt",
              ],
              required: false,
            },
          ],
        },
      ],
    });

    if (!hotel) {
      return res
        .status(404)
        .json({ success: false, message: "Hotel not found" });
    }

    // Calculate remaining days for the hotel
    const hotelData = hotel.toJSON();

    if (hotelData.approval_date) {
      const approvalDate = new Date(hotelData.approval_date);
      const today = new Date();
      const daysSinceApproval = Math.floor(
        (today - approvalDate) / (1000 * 60 * 60 * 24)
      );
      const daysRemaining = Math.max(0, 365 - daysSinceApproval);

      hotelData.days_since_approval = daysSinceApproval;
      hotelData.days_remaining = daysRemaining;
      hotelData.expires_on = new Date(
        approvalDate.getTime() + 365 * 24 * 60 * 60 * 1000
      );
    } else {
      hotelData.days_since_approval = null;
      hotelData.days_remaining = null;
      hotelData.expires_on = null;
    }

    // Transform the appointments data
    if (hotelData.appointments && hotelData.appointments.length > 0) {
      hotelData.appointments = await Promise.all(
        hotelData.appointments.map(async (appointment) => {
          // Convert to JSON if it's a Sequelize instance, otherwise use as is
          const appointmentObj = appointment.toJSON
            ? appointment.toJSON()
            : appointment;
          // Get the matching service
          const matchingService = appointmentObj.SpaServices?.find(
            (service) => service.id === appointmentObj.service_id
          );
          // Replace services array with single SpaService object
          delete appointmentObj.SpaServices;
          appointmentObj.SpaService = matchingService || null;

          // Fetch spa billing details for this appointment
          if (appointmentObj.id) {
            try {
              const spaBilling = await SpaBilling.findOne({
                where: { appointment_id: appointmentObj.id },
              });

              if (spaBilling) {
                const billingObj = spaBilling.toJSON();
                // Add billing details to appointment
                appointmentObj.SpaBilling = {
                  id: billingObj.id,
                  customer_id: billingObj.customer_id,
                  appointment_id: billingObj.appointment_id,
                  service_id: billingObj.service_id,
                  therapist_name: billingObj.therapist_name,
                  time: billingObj.time,
                  gst_percentage: billingObj.gst_percentage,
                  subtotal: billingObj.subtotal,
                  discount: billingObj.discount,
                  final_amount: billingObj.final_amount,
                  hotel_id: billingObj.hotel_id,
                  invoice_number: billingObj.invoice_number,
                  createdAt: billingObj.createdAt,
                  updatedAt: billingObj.updatedAt,
                };

                // Fetch customer details if customer_id exists
                if (billingObj.customer_id) {
                  const customer = await Customer.findOne({
                    where: { id: billingObj.customer_id },
                  });

                  if (customer) {
                    appointmentObj.SpaBilling.customer = {
                      id: customer.id,
                      name: customer.name,
                      mobileNumber: customer.mobileNumber,
                      totalCost: customer.totalCost,
                      guest_id: customer.guest_id,
                      hotel_id: customer.hotel_id,
                    };
                  }
                }
              } else {
                appointmentObj.SpaBilling = null;
              }
            } catch (error) {
              console.error(
                `Error fetching spa billing for appointment ${appointmentObj.id}:`,
                error
              );
              appointmentObj.SpaBilling = null;
            }
          } else {
            appointmentObj.SpaBilling = null;
          }

          return appointmentObj;
        })
      );
    }

    return res.status(200).json({ success: true, data: hotelData });
  } catch (error) {
    console.error("Error fetching hotel by ID:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching hotel information",
      error: error.message,
    });
  }
};

// export const hotelByIdinfo = async (req, res) => {
//   try {
//     const { id } = req.params; // Get hotel ID from request parameters

//     // Fetch hotel information along with rooms, owner, employees, and spa information
//     const hotel = await Hotel.findOne({
//       where: { hotel_id: id },
//       include: [
//         {
//           model: User,
//           as: "owner",
//           attributes: ["id", "name", "email", "mobile"],
//         },
//         {
//           model: Room,
//           attributes: ["room_number", "room_type", "ac_no_ac", "roomstatus"],
//         },
//         {
//           model: Employee,
//           as: "employees",
//           attributes: ["EmployeeID", "EmployeeName", "role", "DateOfJoining", "email"],
//         },
//         {
//           model: SpaAppointment,
//           as: "appointments",
//           attributes: ["id", "mobile_number", "name", "therapist_name", "appointment_time","service_id"],
//           include: [
//             {
//               model: SpaService,
//               as: "services",
//               attributes: ["id", "service_name", "price"],
//               through: { attributes: [] }, // Ensures no extra junction table data
//             },
//           ],
//         },
//       ],
//     });

//     // Check if hotel was found
//     if (!hotel) {
//       return res.status(404).json({
//         success: false,
//         message: "Hotel not found",
//       });
//     }

//     // Respond with hotel information
//     return res.status(200).json({
//       success: true,
//       data: hotel,
//     });
//   } catch (error) {
//     console.error("Error fetching hotel by ID:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Error fetching hotel information",
//       error: error.message,
//     });
//   }
// };

export const getHotelDetails = async (req, res) => {
  try {
    const { hotel_id } = req.body; // Extract hotel_id from request body

    if (!hotel_id) {
      return res
        .status(400)
        .json({ success: false, message: "Hotel ID is required" });
    }

    const hotel = await Hotel.findOne({
      where: { hotel_id }, // Use hotel_id directly
      attributes: [
        "hotel_id",
        "hotel_name",
        "type",
        "gst_number",
        "gst_percentage",
        "isActive",
      ],
    });

    if (!hotel) {
      return res.status(404).json({
        success: false,
        message: "Hotel not found",
      });
    }

    res.status(200).json({
      success: true,
      data: hotel,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching hotel details",
      error: error.message,
    });
  }
};

export const getCronJobStatusController = async (req, res) => {
  try {
    const status = getCronJobStatus();
    res.status(200).json({
      success: true,
      message: "Cron job status retrieved successfully",
      data: status,
    });
  } catch (error) {
    console.error("Error fetching cron job status:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching cron job status",
      error: error.message,
    });
  }
};

export const manualHotelDeactivationController = async (req, res) => {
  try {
    const result = await manualHotelDeactivation();

    if (result.success) {
      res.status(200).json({
        success: true,
        message:
          result.message ||
          `Successfully processed ${result.deactivatedCount} hotels`,
        data: result,
      });
    } else {
      res.status(500).json({
        success: false,
        message: "Error in manual deactivation process",
        error: result.error,
      });
    }
  } catch (error) {
    console.error("Error in manual hotel deactivation controller:", error);
    res.status(500).json({
      success: false,
      message: "Error in manual deactivation process",
      error: error.message,
    });
  }
};
