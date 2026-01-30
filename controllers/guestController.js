import { Op } from "sequelize";
import sequelize from "../config/database.js";
import Guest from "../models/guest.js";
import createError from "http-errors";
import Reservation from "../models/reservation.js";
import SpaAppointment from "../models/SpaAppointment.js";
import CustomerMenu from "../models/customermenuitem.js";
import Room from "../models/room.js";
import SpaService from "../models/SpaService.js";
import HotelMenu from "../models/hotelmenu.js";
import Customer from "../models/customer.js";
import GuestPartner from "../models/guest_partners.js";

// Reusable error handler
const handleError = (res, error, message) => {
  console.error(`Guest Error: ${error.message}`);
  return res.status(error.status || 500).json({
    success: false,
    message: message || "Internal server error",
    error: error.message,
  });
};

// Create Guest with validation
export const createGuest = async (req, res) => {
  // console.log("Request User:", req.user);
  // console.log("Hotel ID from Request:", req.hotelId);

  const loggedInUser = req.hotelId;

  try {
    const guestData = { ...req.body, hotel_id: loggedInUser };
    const {
      first_name,
      last_name,
      gender,
      age,
      date_of_birth,
      mobile_number,
      middle_name,
      email,
      vehicle_number,
      address,
      zip_code,
      nationality,
      arrive_from,
      departure_to,
      country,
      state,
      city,
      purpose_of_visit,
      business_source,
      company_name,
      pax_guests,
    } = guestData;

    // Validate required fields in one check
    const requiredFields = {
      first_name,
      last_name,
      gender,
      date_of_birth,
      mobile_number,
    };
    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value)
      .map(([key]) => key);

    if (missingFields.length) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    // Validate gender and date_of_birth
    const validGenders = ["Male", "Female", "Other"];
    if (!validGenders.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gender value",
      });
    }

    // if (new Date(date_of_birth) >= new Date()) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Date of birth must be in the past",
    //   });
    // }

    // Check for existing guest
    const existingGuest = await Guest.findOne({
      where: { mobile_number },
    });

    if (existingGuest) {
      // Update existing guest with new information
      await existingGuest.update(guestData);
      return res.status(200).json({
        success: true,
        message: "Guest information updated successfully",
        data: existingGuest,
      });
    }

    // Create new guest if not found
    const newGuest = await Guest.create(guestData);
    return res.status(201).json({
      success: true,
      message: "Guest created successfully",
      data: newGuest,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create guest",
      error: error.message,
    });
  }
};

// Get All Guests with enhanced pagination and filtering
// const getAllGuests = async (req, res) => {

//   try {
//     const {
//       page = 1,
//       limit = 10,
//       search,
//       sort_by = "createdAt",
//       sort_order = "DESC",
//       nationality,
//       gender,
//     } = req.query;

//     const offset = (page - 1) * limit;

//     const queryOptions = {
//       limit: parseInt(limit),
//       offset: parseInt(offset),
//       order: [[sort_by, sort_order]],
//       attributes: {
//         exclude: ["updatedAt"],
//       },
//     };

//     if (search) {
//       queryOptions.where = {
//         [Op.or]: [
//           { first_name: { [Op.iLike]: `%${search}%` } },
//           { last_name: { [Op.iLike]: `%${search}%` } },
//           { mobile_number: { [Op.iLike]: `%${search}%` } },
//           { email: { [Op.iLike]: `%${search}%` } },
//         ],
//       };
//     }

//     if (nationality)
//       queryOptions.where = { ...queryOptions.where, nationality };
//     if (gender) queryOptions.where = { ...queryOptions.where, gender };

//     const [guests, totalCount] = await Promise.all([
//       findAll(queryOptions),
//       count(queryOptions.where ? { where: queryOptions.where } : {}),
//     ]);

//     return res.status(200).json({
//       success: true,
//       data: guests,
//       pagination: {
//         total: totalCount,
//         totalPages: Math.ceil(totalCount / limit),
//         currentPage: parseInt(page),
//         limit: parseInt(limit),
//       },
//     });
//   } catch (error) {
//     return handleError(res, error, "Failed to fetch guests");
//   }
// };

export const getAllGuests = async (req, res) => {
  const loggedInUser = req.hotelId;
  // const hotel_id = req.hotelId;
  // console.log("first", loggedInUser);

  try {
    const {
      page = 1,
      limit = 10,
      search,
      sort_by = "createdAt",
      sort_order = "DESC",
      nationality,
      gender,
    } = req.query;

    const offset = (page - 1) * limit;

    const queryOptions = {
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort_by, sort_order]],
      attributes: {
        exclude: ["updatedAt"],
      },
      where: {
        hotel_id: loggedInUser, // This ensures only guests from user's hotel are shown
      },
    };

    if (search) {
      queryOptions.where[Op.or] = [
        { first_name: { [Op.iLike]: `%${search}%` } },
        { last_name: { [Op.iLike]: `%${search}%` } },
        { mobile_number: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (nationality) {
      queryOptions.where.nationality = nationality;
    }
    if (gender) {
      queryOptions.where.gender = gender;
    }

    const [guests, totalCount] = await Promise.all([
      Guest.findAll(queryOptions),
      Guest.count({ where: queryOptions.where }),
    ]);

    return res.status(200).json({
      success: true,
      data: guests,
      pagination: {
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch guests");
  }
};

// Get Guest by ID with detailed error handling
// const getGuestById = async (req, res) => {
//   try {
//     const { id } = req.params;

//     // Validate ID is a number
//     const guestId = parseInt(id);
//     if (isNaN(guestId)) {
//       throw createError(400, "Guest ID must be a valid number");
//     }

//     const guest = await Guest.findByPk(guestId);
//     if (!guest) throw createError(404, "Guest not found");

//     return res.status(200).json({
//       success: true,
//       data: guest,
//     });
//   } catch (error) {
//     return handleError(res, error, "Failed to fetch guest");
//   }
// };

const getGuestById = async (req, res) => {
  try {
    const hotel_id = req.hotelId || req.user.hotel_id;
    const { id } = req.params;
    const guestId = parseInt(id);

    if (isNaN(guestId)) {
      throw createError(400, "Guest ID must be a valid number");
    }

    const guest = await Guest.findByPk(guestId, {
      include: [
        {
          model: Reservation,
          as: "guest_reservations",
          required: false,
          where: {
            hotel_id: hotel_id,
          },
          include: [
            {
              model: Room,
              as: "room",
              required: false,
              attributes: ["room_number", "room_type", "tariff", "ac_no_ac"],
            },
          ],
        },
        {
          model: SpaAppointment,
          as: "spa_appointments",
          required: false,
          where: {
            hotel_id: hotel_id,
          },
          include: [
            {
              model: SpaService,
              attributes: ["service_name", "duration", "price"],
            },
          ],
        },
        {
          model: GuestPartner,
          as: "partners",
          required: false,
        },
      ],
      nest: true,
    });

    if (!guest) throw createError(404, "Guest not found");

    // Fetch customers separately using guest_id
    let customers = await Customer.findAll({
      where: {
        guest_id: guestId,
        hotel_id: hotel_id,
      },
      order: [["id", "DESC"]],
    });

    // console.log(customers,"customers12")

    // Fetch CustomerMenus separately for each customer
    const allCustomerMenus = [];
    for (let customer of customers) {
      const customerMenus = await CustomerMenu.findAll({
        where: {
          customer_id: customer.id,
          hotel_id: hotel_id,
        },
        include: [
          {
            model: HotelMenu,
            required: true,
            attributes: ["dish", "type", "cost"],
          },
        ],
      });
      customer.setDataValue("CustomerMenus", customerMenus);
      allCustomerMenus.push(...customerMenus);
    }
    // console.log(customers,'customer')

    // Add customers to guest object
    guest.customers = customers;

    // Debug logging
    console.log("Guest ID:", guestId, typeof guestId);
    console.log("Hotel ID:", hotel_id, typeof hotel_id);
    // console.log("Customers found:", customers.length);
    console.log(
      "Customers data:",
      customers.map((c) => ({
        id: c.id,
        guest_id: c.guest_id,
        hotel_id: c.hotel_id,
        totalCost: c.totalCost,
      }))
    );

    // Query without filters to see all customers
    const allCustomers = await Customer.findAll({
      where: { hotel_id: hotel_id },
      limit: 5,
    });
    console.log(
      "Sample customers for this hotel:",
      allCustomers.map((c) => ({
        id: c.id,
        guest_id: c.guest_id,
        hotel_id: c.hotel_id,
      }))
    );

    // guest existence already validated above

    const roomCharges = Array.isArray(guest?.guest_reservations)
      ? guest.guest_reservations.reduce((total, reservation) => {
          const nights = reservation.number_of_nights || 0;
          const roomRate = reservation.room?.tariff || 0;
          const roomTotal = nights * roomRate;
          return total + (roomTotal + (reservation.food_charges || 0));
        }, 0)
      : 0;

    const spaCharges =
      guest?.spa_appointments?.reduce((total, appointment) => {
        const price = Number(appointment?.SpaService?.price || 0);
        return total + price;
      }, 0) || 0;

    // Prefer computing restaurant charges from actual menu items fetched for this hotel
    const restaurantOrders = allCustomerMenus.map((customerMenu) => ({
      item: customerMenu.HotelMenu.dish,
      category: customerMenu.HotelMenu.type,
      quantity: customerMenu.quantity,
      rate: customerMenu.HotelMenu.cost,
      amount:
        Number(customerMenu.HotelMenu.cost) * Number(customerMenu.quantity),
    }));

    const restaurantCharges = restaurantOrders.reduce(
      (sum, o) => sum + (o.amount || 0),
      0
    );

    const gst = (roomCharges + spaCharges + restaurantCharges) * 0.18;
    const totalAmount = roomCharges + spaCharges + restaurantCharges;

    const guestData = {
      guest_details: {
        name: `${guest.first_name} ${guest.last_name}`,
        mobile: guest.mobile_number,
        email: guest.email,
        arrive_from: guest.arrive_from,
        departure_to: guest.departure_to,
        nationality: guest.nationality,
        gender: guest.gender,
        age: guest.age,
        vehicle_number: guest.vehicle_number,
        date_of_birth: guest.date_of_birth,
        address: guest.address,
      },
      billing: {
        summary: {
          room_charges: roomCharges,
          spa_charges: Number(spaCharges),
          restaurant_charges: restaurantCharges,
          gst: gst,

          total_amount: totalAmount,
        },
        breakdown: {
          room_details: Array.isArray(guest?.guest_reservations)
            ? guest.guest_reservations.map((reservation) => ({
                reservation_id: reservation.reservation_id,
                check_in: reservation.check_in_date,
                check_out: reservation.check_out_date,
                nights: reservation.number_of_nights,
                room_number: reservation.room?.room_number,
                room_type: reservation.room?.room_type,
                ac_type: reservation.room?.ac_no_ac,
                rate_per_night: reservation.room?.tariff,
                payment_mode: reservation.payment_mode,
                remark: reservation.remark,
                food_charges: reservation.food_charges,
                amount:
                  (reservation.room?.tariff || 0) *
                  (reservation.number_of_nights || 0),
              }))
            : [],
          spa_services:
            guest?.spa_appointments?.map((appointment) => ({
              service: appointment.SpaService?.service_name,
              date: appointment.appointment_time,
              duration: appointment.SpaService?.duration,
              therapist: appointment.therapist_name,
              status: appointment.status,
              amount: appointment.SpaService?.price,
            })) || [],
          restaurant_orders: restaurantOrders,
        },
      },
    };

    return res.status(200).json({
      success: true,
      data: guestData,
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch guest billing details");
  }
};

// Update Guest with validation
const updateGuest = async (req, res) => {
  try {
    const guestId = req.params.id;
    const updateData = req.body;

    if (!guestId) {
      throw createError(400, "Guest ID must not be empty");
    }

    const guest = await Guest.findOne({
      where: {
        guest_id: guestId,
      },
    });

    if (!guest) {
      throw createError(404, "Guest not found");
    }

    const updatedGuest = await guest.update(updateData);

    return res.status(200).json({
      success: true,
      message: "Guest updated successfully",
      data: updatedGuest,
    });
  } catch (error) {
    return handleError(res, error, "Failed to update guest");
  }
};

// Delete Guest
const deleteGuest = async (req, res) => {
  try {
    const { id } = req.params;

    // First find the guest
    const guest = await Guest.findByPk(id);
    if (!guest) throw createError(404, "Guest not found");

    // Option 1: Delete associated reservations first
    await Reservation.destroy({
      where: { guest_id: id },
    });

    // Then delete the guest
    await guest.destroy();

    return res.status(200).json({
      success: true,
      message: "Guest and associated reservations deleted successfully",
    });

    /* Option 2: If you want to prevent deletion of guests with reservations
    const hasReservations = await Reservation.findOne({
      where: { guest_id: id }
    });

    if (hasReservations) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete guest with existing reservations"
      });
    }
    */
  } catch (error) {
    return handleError(res, error, "Failed to delete guest");
  }
};

const getAllGuestsparticultfields = async (req, res) => {
  const loggedInUser = req.hotelId;
  try {
    const { page = 1, pageSize = 10 } = req.body;
    // const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;

    // console.log("hotel_id123",hotel_id);

    // Query using Sequelize methods
    const { count, rows: guests } = await Guest.findAndCountAll({
      offset: offset,
      limit: parseInt(pageSize),
      where: {
        hotel_id: loggedInUser,
      },
    });

    if (!guests.length) {
      return res.status(200).json({
        success: false,
        message: "No guests found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        guests,
        pagination: {
          total: count,
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / pageSize),
        },
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching guests.",
    });
  }
};

const getGuestByMobileNumber = async (req, res) => {
  try {
    const { mobile_number } = req.params;
    const hotel_id = req.hotelId || req.user.hotel_id;
    const guest = await Guest.findOne({
      where: { mobile_number, hotel_id: hotel_id },
    });
    console.log(hotel_id);
    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found with this mobile number",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Guest found successfully",
      data: guest,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch guest data",
      error: error.message,
    });
  }
};

export default {
  createGuest,
  getAllGuests,
  getGuestById,
  updateGuest,
  deleteGuest,
  getAllGuestsparticultfields,
  getGuestByMobileNumber,
};
