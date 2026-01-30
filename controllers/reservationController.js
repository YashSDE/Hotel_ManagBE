import Hotel from "../models/hotel.js";
import { Reservation } from "../models/reservation.js";
import { Op } from "sequelize";
import Room from "../models/room.js";
import Employee from "../models/employee.js";
import User from "../models/user.js";
import { uploadFiles } from "../utils/multer.js";
import RoomHistory from "../models/RoomHistory.js";
import Guest from "../models/guest.js";
import GuestPartner from "../models/guest_partners.js";
import sequelize from "../config/database.js";
import EmployeeSalary from "../models/employeeSalary.js";
import HotelMenu from "../models/hotelmenu.js";
import CustomerMenu from "../models/customermenuitem.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaService from "../models/SpaService.js";
import Customer from "../models/customer.js";
import Billing from "../models/billDetail.js";

// Define reservation status enum values
const RESERVATION_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  CHECKED_IN: "CHECKED_IN",
  CHECKED_OUT: "CHECKED_OUT",
  CANCELLED: "CANCELLED",
};

export const getAllReservations = async (req, res) => {
  try {
    const reservations = await Reservation.findAll();
    return res.status(200).json({
      success: true,
      data: reservations,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// export const getReservationById = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const reservation = await Reservation.findByPk(id);

//     if (!reservation) {
//       return res.status(404).json({
//         success: false,
//         message: "Reservation not found",
//       });
//     }

//     // Transform the response to a more organized structure
//     const response = {
//       reservation_details: {
//         reservation_id: reservation.reservation_id,
//         check_in_date: reservation.check_in_date,
//         check_out_date: reservation.check_out_date,
//         number_of_nights: reservation.number_of_nights,
//         status: reservation.status,
//         tariff_charges: reservation.tariff_charges,
//         food_charges: reservation.food_charges,
//         discount: reservation.discount,
//         payment_mode: reservation.payment_mode,
//         remark: reservation.remark,
//         guest_type: reservation.guest_type,
//         id_proof_type: reservation.id_proof_type,
//         id_proof_front: reservation.id_proof_front,
//         id_proof_back: reservation.id_proof_back,
//         guest_photo: reservation.guest_photo,
//         created_at: reservation.createdAt,
//         updated_at: reservation.updatedAt,
//         no_of_beds: reservation.no_of_beds,
//       },
//       guest_details: reservation.guest,
//       room_details: reservation.room,
//       hotel_details: reservation.hotel,
//     };

//     return res.status(200).json({
//       success: true,
//       data: reservation,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message: error.message,
//     });
//   }
// };

export const getReservationById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("=== getReservationById START ===");
    console.log("Reservation ID:", id);

    const reservation = await Reservation.findByPk(id, {
      include: [
        {
          model: Guest,
          as: "guest",
          required: false,
          include: [
            {
              model: GuestPartner,
              as: "partners",
              required: false,
            },
          ],
        },
        {
          model: Room,
          as: "room",
        },
      ],
    });

    const billing = await Billing.findOne({
      where: { reservation_id: id },
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    console.log("Reservation found:", reservation.reservation_id);
    console.log("Guest ID from reservation:", reservation.guest_id);
    console.log("Hotel ID:", reservation.hotel_id);

    // Constrain spa appointments to this reservation's hotel and billing type
    const spaWhere = {
      guest_id: reservation.guest_id,
      hotel_id: reservation.hotel_id,
      billing_type: "room",
    };
    console.log("Spa where clause:", JSON.stringify(spaWhere, null, 2));

    const spaAppointments = await SpaAppointment.findAll({
      where: spaWhere,
      attributes: [
        "id",
        "service_id",
        "appointment_time",
        "therapist_name",
        "status",
        "mobile_number",
      ],
      include: [
        {
          model: SpaService,
          attributes: ["id", "service_name", "price", "duration"],
        },
      ],
    });

    console.log("Spa appointments found:", spaAppointments.length);

    // Add null check for guest_id before customer lookup
    let foodOrders = [];
    let totalFoodCharges = 0;

    console.log(
      "Looking for customer with guest_id:",
      reservation.guest?.guest_id
    );

    if (reservation.guest?.guest_id) {
      const customer = await Customer.findOne({
        where: {
          guest_id: reservation.guest.guest_id,
          hotel_id: reservation.hotel_id,
        },
      });

      if (customer) {
        console.log(
          "Found customer:",
          customer.id,
          "for guest_id:",
          reservation.guest.guest_id
        );

        const cmWhere = {
          customer_id: customer.id,
          hotel_id: reservation.hotel_id,
        };
        foodOrders = await CustomerMenu.findAll({
          where: cmWhere,
          include: [
            {
              model: HotelMenu,
              attributes: ["id", "dish", "cost", "type"],
              required: false,
            },
          ],
          attributes: ["id", "quantity", "menuId", "createdAt", "billing_type"],
        });

        console.log("Food orders query where clause:", cmWhere);

        console.log("Food orders found:", foodOrders.length);

        // Debug: Check all orders for this customer
        if (foodOrders.length === 0) {
          const allOrders = await CustomerMenu.findAll({
            where: {
              customer_id: customer.id,
              hotel_id: reservation.hotel_id,
            },
            attributes: ["id", "quantity", "menuId", "billing_type"],
          });
          console.log("All orders for customer:", allOrders.length);
          console.log("Billing types found:", [
            ...new Set(allOrders.map((o) => o.billing_type)),
          ]);
        }

        totalFoodCharges = foodOrders.reduce((total, order) => {
          const menuCost = order.HotelMenu?.cost
            ? Number(order.HotelMenu.cost)
            : 0;
          const quantity = Number(order.quantity) || 0;
          return total + menuCost * quantity;
        }, 0);
      } else {
        console.log(
          "No customer found for guest_id:",
          reservation.guest.guest_id
        );
      }
    }
    const response = {
      billing_details: billing?.id,
      reservation_details: {
        reservation_id: reservation.reservation_id,
        check_in_date: reservation.check_in_date,
        check_out_date: reservation.check_out_date,
        check_in_time: reservation.check_in_time,
        check_out_time: reservation.check_out_time,
        number_of_nights: reservation.number_of_nights,
        status: reservation.status,
        tariff_charges: reservation.tariff_charges,
        food_charges: totalFoodCharges,
        spa_charges: spaAppointments.reduce((total, appointment) => {
          return total + (appointment.SpaService?.price || 0);
        }, 0),
        discount: reservation.discount,
        payment_mode: reservation.payment_mode,
        remark: reservation.remark,
        guest_type: reservation.guest_type,
        booking_source: reservation.booking_source,
        id_proof_type: reservation.id_proof_type,
        id_proof_front: reservation.id_proof_front,
        id_proof_back: reservation.id_proof_back,
        guest_photo: reservation.guest_photo,
        created_at: reservation.createdAt,
        updated_at: reservation.updatedAt,
        no_of_beds: reservation.no_of_beds,
        ac_non_ac: reservation.ac_non_ac,
        additional_Note: reservation.additional_Note,
        extra_bed_charges: reservation.extrabedcharges,
        Amount_Advance: reservation.Amount_Advance,
        Amount_Status: reservation.Amount_Status,
        pending_amount: billing?.pending_amount || 0,
        pending_received_amount: billing?.pendin_received_amount || 0,
        pending_received_date: billing?.pending_received_date || null,
        payment_mode: billing?.payment_mode || null,
        additional_note: billing?.additional_note || null,
      },
      guest_details: {
        guest_id: reservation.guest.guest_id,
        first_name: reservation.guest.first_name,
        middle_name: reservation.guest.middle_name,
        last_name: reservation.guest.last_name,
        guest_name: `${reservation.guest.first_name} ${reservation.guest.middle_name} ${reservation.guest.last_name}`,
        gender: reservation.guest.gender,
        date_of_birth: reservation.guest.date_of_birth,
        age: reservation.guest.age,
        mobile_number: reservation.guest.mobile_number,
        email: reservation.guest.email,
        vehicle_number: reservation.guest.vehicle_number,
        address: reservation.guest.address,
        zip_code: reservation.guest.zip_code,
        nationality: reservation.guest.nationality,
        arrive_from: reservation.guest.arrive_from,
        departure_to: reservation.guest.departure_to,
        country: reservation.guest.country,
        state: reservation.guest.state,
        city: reservation.guest.city,
        purpose_of_visit: reservation.guest.purpose_of_visit,
        business_source: reservation.guest.business_source,
        company_name: reservation.guest.company_name,
        pax_guests: reservation.guest.pax_guests,
        hotel_id: reservation.guest.hotel_id,
        partners: reservation.guest.partners || [],
      },
      room_details: {
        room_id: reservation.room.room_id,
        room_number: reservation.room.room_number,
        room_type: reservation.room.room_type,
        ac_no_ac: reservation.room.ac_no_ac,
        roomstatus: reservation.room.roomstatus,
        tariff: reservation.room.tariff,
      },
      spa_appointments: spaAppointments.map((appointment) => ({
        id: appointment.id,
        service_id: appointment.service_id,
        service_name: appointment.SpaService?.service_name,
        price: appointment.SpaService?.price,
        duration: appointment.SpaService?.duration,
        appointment_time: appointment.appointment_time,
        therapist_name: appointment.therapist_name,
        status: appointment.status,
        mobile_number: appointment.mobile_number,
      })),
      food_orders_detail: foodOrders.map((order) => ({
        menuId: order.menuId,
        dish: order.HotelMenu?.dish,
        quantity: order.quantity,
        cost: order.HotelMenu?.cost,
        subtotal: order.quantity * (order.HotelMenu?.cost || 0),
        orderDate: order.createdAt,
      })),
    };

    console.log("=== getReservationById END ===");
    console.log("Total food orders:", foodOrders.length);
    console.log("Total spa appointments:", spaAppointments.length);

    return res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Error in getReservationById:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const createReservation = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    // Debug logs
    // console.log('Files received:', req.files);
    // console.log('Body received:', req.body);

    // Extract file paths from req.files
    const idProofFront = req.files?.id_proof_front?.[0]?.path || null;
    const idProofBack = req.files?.id_proof_back?.[0]?.path || null;
    const guestPhoto = req.files?.guest_photo?.[0]?.path || null;

    // Extract guest partners data
    const guestPartners = [];

    // Check if guest_partners exists and is an array
    if (Array.isArray(req.body.guest_partners)) {
      req.body.guest_partners.forEach((partner, index) => {
        const partnerData = {
          guest_id: req.body.guest_id,
          name: partner.name,
          mobile_number: partner.mobile_number,
          gender: partner.gender,
          relationship: partner.relationship,
          id_proof_type: partner.id_proof_type,
          id_proof_front:
            req.files[`guest_partners[${index}][id_proof_front]`]?.[0]?.path ||
            null,
          id_proof_back:
            req.files[`guest_partners[${index}][id_proof_back]`]?.[0]?.path ||
            null,
          partner_photo:
            req.files[`guest_partners[${index}][partner_photo]`]?.[0]?.path ||
            null,
        };

        // console.log(`Partner ${index} data:`, partnerData);

        // Only add partner if required fields are present
        if (
          partnerData.name &&
          partnerData.mobile_number &&
          partnerData.gender &&
          partnerData.relationship
        ) {
          guestPartners.push(partnerData);
        }
      });
    }

    // console.log('Final guest partners array:', guestPartners);

    // Determine Amount_Status based on advance payment
    const advanceAmount = Number(req.body.Amount_Advance) || 0;
    let amountStatus = null;
    if (advanceAmount > 0) {
      amountStatus = "ADVANCE_PAID";
    }

    // Construct reservation data
    const reservationData = {
      guest_id: req.body.guest_id,
      room_id: req.body.room_id,
      guest_name: req.body.guest_name,
      check_in_date: req.body.check_in_date,
      check_out_date: req.body.check_out_date,
      number_of_nights: req.body.number_of_nights,
      room_type: req.body.room_type,
      ac_non_ac: req.body.ac_non_ac,
      tariff_charges: req.body.tariff_charges,
      food_charges:
        typeof req.body.food_charges === "number" && req.body.food_charges >= 0
          ? req.body.food_charges
          : 0,
      no_of_beds: req.body.no_of_beds || 1,
      discount: req.body.discount || 0,
      payment_mode: req.body.payment_mode,
      remark: req.body.remark,
      guest_type: req.body.guest_type || "regular",
      id_proof_type: req.body.id_proof_type,
      status: req.body.status || "PENDING",
      hotel_id: req.hotelId,
      id_proof_front: idProofFront,
      id_proof_back: idProofBack,
      guest_photo: guestPhoto,
      booking_source: req.body.booking_source,
      package: req.body.package || null,
      extrabedcharges: req.body.extrabedcharges || 0,
      Amount_Advance: advanceAmount,
      Amount_Status: amountStatus,
    };

    // Save reservation in the database
    const reservation = await Reservation.create(reservationData, {
      transaction: t,
    });

    // Create guest partners if any
    if (guestPartners.length > 0) {
      // console.log('Creating guest partners:', guestPartners);
      try {
        const createdPartners = await GuestPartner.bulkCreate(guestPartners, {
          transaction: t,
          validate: true,
        });
        // console.log('Created partners:', createdPartners);
      } catch (error) {
        console.error("Error creating partners:", error);
        throw error;
      }
    }

    // Fetch the complete reservation data with partners
    const completeReservation = await Reservation.findOne({
      where: { reservation_id: reservation.reservation_id },
      include: [
        {
          model: Guest,
          as: "guest",
          include: [
            {
              model: GuestPartner,
              as: "partners",
              required: false,
            },
          ],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type"],
        },
      ],
      transaction: t,
    });

    await t.commit();

    res.status(200).json({
      success: true,
      message: "Reservation created successfully with guest partners",
      data: completeReservation,
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }
    console.error("Error creating reservation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create reservation",
      error: error.message,
    });
  }
};

export const updateReservation = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    // Handle empty numeric fields and convert string to number where required
    updateData.food_charges = updateData.food_charges
      ? parseFloat(updateData.food_charges)
      : 0;
    updateData.discount = updateData.discount
      ? parseFloat(updateData.discount)
      : 0;
    updateData.extrabedcharges = updateData.extrabedcharges
      ? parseInt(updateData.extrabedcharges, 10)
      : 0;
    updateData.number_of_nights = updateData.number_of_nights
      ? parseInt(updateData.number_of_nights, 10)
      : 0;
    updateData.no_of_beds = updateData.no_of_beds
      ? parseInt(updateData.no_of_beds, 10)
      : 0; // Added no_of_beds

    // Handle string fields
    updateData.package = updateData.package || "CONTINENTAL PLAN";
    updateData.guest_name = updateData.guest_name || null;
    updateData.check_in_date = updateData.check_in_date || null;
    updateData.check_in_time = updateData.check_in_time || null;
    updateData.check_out_date = updateData.check_out_date || null;
    updateData.check_out_time = updateData.check_out_time || null;
    updateData.room_type = updateData.room_type || null;
    updateData.ac_non_ac = updateData.ac_non_ac || null;
    updateData.room_type = updateData.room_type || null;
    updateData.payment_mode = updateData.payment_mode || null;
    updateData.remark = updateData.remark || null;
    updateData.guest_type = updateData.guest_type || null;
    updateData.id_proof_type = updateData.id_proof_type || null;
    updateData.booking_source = updateData.booking_source || null;
    updateData.additional_Note = updateData.additional_Note || null;

    // Handle file uploads if present
    if (req.files) {
      if (req.files.id_proof_front) {
        updateData.id_proof_front = req.files.id_proof_front[0].path;
      }
      if (req.files.id_proof_back) {
        updateData.id_proof_back = req.files.id_proof_back[0].path;
      }
      if (req.files.guest_photo) {
        updateData.guest_photo = req.files.guest_photo[0].path;
      }
    }

    // Handle status (must be provided in the request)
    if (updateData.status) {
      updateData.status = updateData.status.toUpperCase();
    } else {
      return res.status(400).json({
        success: false,
        message: "Status field is required.",
      });
    }

    // Find the reservation
    const reservation = await Reservation.findByPk(id);
    if (!reservation) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    // Remove guest_partners from updateData as we'll handle it separately
    const guestPartners = Array.isArray(updateData.guest_partners)
      ? updateData.guest_partners
      : [];
    delete updateData.guest_partners;

    // Update reservation data
    await reservation.update(updateData, { transaction: t });

    // Handle guest partners updates
    if (guestPartners.length > 0) {
      // Get existing partners
      const existingPartners = await GuestPartner.findAll({
        where: { guest_id: reservation.guest_id },
        transaction: t,
      });

      // Create a map of existing partners by mobile number for easy lookup
      const existingPartnersMap = new Map(
        existingPartners.map((partner) => [partner.mobile_number, partner])
      );

      // Process each partner in the update request
      const partnerPromises = guestPartners.map(async (partner, index) => {
        const partnerData = {
          guest_id: reservation.guest_id,
          name: partner.name,
          mobile_number: partner.mobile_number,
          gender: partner.gender,
          relationship: partner.relationship,
          id_proof_type: partner.id_proof_type,
          id_proof_front:
            req.files?.[`guest_partners[${index}][id_proof_front]`]?.[0]
              ?.path || partner.id_proof_front,
          id_proof_back:
            req.files?.[`guest_partners[${index}][id_proof_back]`]?.[0]?.path ||
            partner.id_proof_back,
          partner_photo:
            req.files?.[`guest_partners[${index}][partner_photo]`]?.[0].path ||
            partner.partner_photo,
        };

        const existingPartner = existingPartnersMap.get(partner.mobile_number);
        if (existingPartner) {
          // Update existing partner
          existingPartnersMap.delete(partner.mobile_number);
          return existingPartner.update(partnerData, { transaction: t });
        } else {
          // Create new partner
          return GuestPartner.create(partnerData, { transaction: t });
        }
      });

      // Process all partner updates/creations
      await Promise.all(partnerPromises);

      // Delete any remaining partners that weren't in the update request
      if (existingPartnersMap.size > 0) {
        await GuestPartner.destroy({
          where: {
            partner_id: Array.from(existingPartnersMap.values()).map(
              (p) => p.partner_id
            ),
          },
          transaction: t,
        });
      }
    } else {
      // If no partners provided in update, remove all existing partners
      await GuestPartner.destroy({
        where: { guest_id: reservation.guest_id },
        transaction: t,
      });
    }

    await t.commit();

    // Fetch updated reservation with all related data
    const updatedReservation = await Reservation.findByPk(id, {
      include: [
        {
          model: Guest,
          as: "guest",
          include: [
            {
              model: GuestPartner,
              as: "partners",
              required: false,
            },
          ],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type"],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Reservation updated successfully",
      data: updatedReservation,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error updating reservation:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update reservation",
      error: error.message,
    });
  }
};

export const deleteReservation = async (req, res) => {
  try {
    const { id } = req.params;
    const reservation = await Reservation.findByPk(id);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    await reservation.destroy();

    return res.status(200).json({
      success: true,
      message: "Reservation deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getHotelReservations = async (req, res) => {
  try {
    const loggedInUser = req.user;
    const hotel_id = req.user.hotel_id;

    // Pagination parameters
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;

    let reservations;
    let total;

    const queryOptions = {
      where: { hotel_id },
      order: [["reservation_id", "DESC"]],
      limit,
      offset,
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: [
            "guest_id",
            "first_name",
            "last_name",
            "mobile_number",
            "email",
          ],
          include: [
            {
              model: GuestPartner,
              as: "partners",
              required: false,
              attributes: [
                "partner_id",
                "name",
                "mobile_number",
                "gender",
                "relationship",
                "id_proof_type",
                "id_proof_front",
                "id_proof_back",
                "partner_photo",
              ],
            },
          ],
        },
        {
          model: Room,
          as: "room",
          attributes: [
            "room_id",
            "room_number",
            "room_type",
            "roomstatus",
            "ac_no_ac",
            "tariff",
          ],
        },
      ],
    };

    // Function to transform reservation data
    const transformReservation = (reservation) => ({
      reservation_details: {
        reservation_id: reservation.reservation_id,
        check_in_date: reservation.check_in_date,
        check_out_date: reservation.check_out_date,
        number_of_nights: reservation.number_of_nights,
        status: reservation.status,
        tariff_charges: reservation.tariff_charges,
        food_charges: reservation.food_charges,
        discount: reservation.discount,
        payment_mode: reservation.payment_mode,
        remark: reservation.remark,
        guest_type: reservation.guest_type,
        package: reservation.package,
        extrabedcharges: reservation.extrabedcharges,
        id_proof_type: reservation.id_proof_type,
        id_proof_front: reservation.id_proof_front,
        id_proof_back: reservation.id_proof_back,
        guest_photo: reservation.guest_photo,
        booking_source: reservation.booking_source,
        created_at: reservation.createdAt,
        updated_at: reservation.updatedAt,
        no_of_beds: reservation.no_of_beds,
        ac_non_ac: reservation.ac_non_ac,
        Amount_Advance: reservation.Amount_Advance,
        Amount_Status: reservation.Amount_Status,
        pending_amount: reservation.pending_amount,
      },
      guest_details: {
        guest_id: reservation.guest?.guest_id,
        guest_name: `${reservation.guest?.first_name || ""} ${
          reservation.guest?.last_name || ""
        }`.trim(),
        mobile_number: reservation.guest?.mobile_number,
        email: reservation.guest?.email,
        partners:
          reservation.guest?.partners?.map((partner) => ({
            partner_id: partner.partner_id,
            name: partner.name,
            mobile_number: partner.mobile_number,
            gender: partner.gender,
            relationship: partner.relationship,
            id_proof_type: partner.id_proof_type,
            id_proof_front: partner.id_proof_front,
            id_proof_back: partner.id_proof_back,
            partner_photo: partner.partner_photo,
          })) || [],
      },
      room_details: {
        room_id: reservation.room?.room_id,
        room_number: reservation.room?.room_number,
        room_type: reservation.room?.room_type,
        room_status: reservation.room?.roomstatus,
        ac_non_ac: reservation.room?.ac_no_ac,
        tariff: reservation.room?.tariff,
      },
    });

    if (loggedInUser.role === "HOTEL_ADMIN") {
      const hotel = await Hotel.findOne({
        where: { createdBy: loggedInUser.id },
      });

      const result = await Reservation.findAndCountAll(queryOptions);
      reservations = result.rows.map(transformReservation);
      total = result.count;
    } else {
      if (!hotel_id) {
        return res.status(400).json({
          success: false,
          message: "Hotel ID is required",
        });
      }

      const result = await Reservation.findAndCountAll(queryOptions);
      reservations = result.rows.map(transformReservation);
      total = result.count;
    }

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      data: {
        reservations,
        pagination: {
          total,
          totalPages,
          currentPage: page,
          limit,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching hotel reservations:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hotel reservations",
      error: error.message,
    });
  }
};

export const checkoutReservation = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    console.log("=== checkoutReservation START ===");
    const { reservation_id } = req.params;
    const { additional_Note } = req.body;
    console.log("Reservation ID:", reservation_id);

    // Get current reservation with room details
    const reservation = await Reservation.findOne({
      where: { reservation_id },
      include: [
        {
          model: Room,
          as: "room",
          attributes: [
            "room_id",
            "room_number",
            "room_type",
            "roomstatus",
            "ac_no_ac",
            "tariff",
          ],
        },
        {
          model: Guest,
          as: "guest",
          attributes: [
            "first_name",
            "last_name",
            "mobile_number",
            "email",
            "guest_id",
          ],
        },
      ],
      transaction: t,
    });

    if (!reservation) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    console.log("Reservation found:", reservation.reservation_id);
    console.log("Guest ID:", reservation.guest?.guest_id);

    // Verify if the reservation is in a valid state for checkout
    if (reservation.status !== "CHECKED_IN") {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Cannot checkout reservation with status ${reservation.status}. Reservation must be CHECKED_IN`,
      });
    }

    const room = reservation.room;

    // Calculate food and spa charges
    console.log("Calculating food and spa charges...");
    let foodOrders = [];
    let totalFoodCharges = 0;
    let spaAppointments = [];
    let totalSpaCharges = 0;

    if (reservation.guest?.guest_id) {
      const customer = await Customer.findOne({
        where: {
          guest_id: reservation.guest.guest_id,
          hotel_id: reservation.hotel_id,
        },
        transaction: t,
      });

      if (customer) {
        console.log(
          "Found customer:",
          customer.id,
          "for guest_id:",
          reservation.guest.guest_id
        );

        // Get food orders
        foodOrders = await CustomerMenu.findAll({
          where: {
            customer_id: customer.id,
            hotel_id: reservation.hotel_id,
          },
          include: [
            {
              model: HotelMenu,
              attributes: ["id", "dish", "cost", "type"],
              required: false,
            },
          ],
          attributes: ["id", "quantity", "menuId", "createdAt", "billing_type"],
          transaction: t,
        });

        totalFoodCharges = foodOrders.reduce((total, order) => {
          const menuCost = order.HotelMenu?.cost
            ? Number(order.HotelMenu.cost)
            : 0;
          const quantity = Number(order.quantity) || 0;
          return total + menuCost * quantity;
        }, 0);

        console.log("Food orders found:", foodOrders.length);
        console.log("Total food charges:", totalFoodCharges);
      } else {
        console.log(
          "No customer found for guest_id:",
          reservation.guest.guest_id
        );
      }

      // Get spa appointments
      spaAppointments = await SpaAppointment.findAll({
        where: {
          guest_id: reservation.guest.guest_id,
          hotel_id: reservation.hotel_id,
        },
        include: [
          {
            model: SpaService,
            attributes: ["id", "service_name", "price", "duration"],
          },
        ],
        transaction: t,
      });

      totalSpaCharges = spaAppointments.reduce((total, appointment) => {
        return total + (appointment.SpaService?.price || 0);
      }, 0);

      console.log("Spa appointments found:", spaAppointments.length);
      console.log("Total spa charges:", totalSpaCharges);
    } else {
      console.log("No guest_id found in reservation");
    }

    // Check for any upcoming reservations for this room
    const upcomingReservation = await Reservation.findOne({
      where: {
        room_id: room.room_id,
        reservation_id: { [Op.ne]: reservation_id },
        status: "CONFIRMED",
        check_in_date: {
          [Op.gte]: new Date(), // Check for reservations from today onwards
        },
      },
      order: [["check_in_date", "ASC"]],
      transaction: t,
    });

    // Create room history entry
    await RoomHistory.create(
      {
        room_id: room.room_id,
        room_number: room.room_number,
        room_type: room.room_type,
        ac_no_ac: room.ac_no_ac,
        roomstatus: room.roomstatus,
        tariff: room.tariff,
        changedBy: req.user.id,
        reservation_id: reservation.reservation_id,
        changeTimestamp: new Date(),
      },
      { transaction: t }
    );

    // Update reservation status to CHECKED_OUT
    const updateData = {
      status: "CHECKED_OUT",
      actual_check_out_date: new Date(),
      food_charges: totalFoodCharges,
    };

    // Add additional_Note if provided
    if (additional_Note) {
      updateData.additional_Note = additional_Note;
    }

    console.log("Updating reservation with food_charges:", totalFoodCharges);
    await reservation.update(updateData, { transaction: t });

    // Update room status based on upcoming reservations
    const newRoomStatus = upcomingReservation ? "RESERVED" : "AVAILABEL";
    await Room.update(
      {
        roomstatus: newRoomStatus,
        updatedBy: req.user.id,
      },
      {
        where: { room_id: room.room_id },
        transaction: t,
      }
    );

    // Fetch updated reservation data
    const updatedReservation = await Reservation.findOne({
      where: { reservation_id },
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type", "roomstatus"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_name", "hotel_id"],
        },
      ],
      transaction: t,
    });

    await t.commit();

    console.log("=== checkoutReservation END ===");
    console.log("Checkout completed successfully");
    console.log("Total food charges:", totalFoodCharges);
    console.log("Total spa charges:", totalSpaCharges);

    return res.status(200).json({
      success: true,
      message: "Checkout successful",
      data: {
        reservation: updatedReservation,
        room_status: newRoomStatus,
        upcoming_reservation: upcomingReservation || null,
        charges: {
          food_charges: totalFoodCharges,
          spa_charges: totalSpaCharges,
          food_orders_count: foodOrders.length,
          spa_appointments_count: spaAppointments.length,
        },
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("Error during checkout:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process checkout",
      error: error.message,
    });
  }
};

export const checkinReservation = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { reservation_id } = req.params;

    // Get current reservation with room details
    const reservation = await Reservation.findOne({
      where: { reservation_id },
      include: [
        {
          model: Room,
          as: "room",
          attributes: [
            "room_id",
            "room_number",
            "room_type",
            "roomstatus",
            "ac_no_ac",
            "tariff",
          ],
        },
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
      ],
      transaction: t,
    });

    if (!reservation) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    // Verify if the reservation is in a valid state for check-in
    if (
      reservation.status !== "CONFIRMED" &&
      reservation.status !== "PENDING"
    ) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Cannot check-in reservation with status ${reservation.status}. Reservation must be CONFIRMED or PENDING`,
      });
    }

    const room = reservation.room;

    // Verify room is available
    if (room.roomstatus === "OCCUPIED") {
      await t.rollback();
      return res.status(500).json({
        success: false,
        message: "Room is currently occupied",
      });
    }

    // Check for any other active check-ins for this room
    const activeCheckIn = await Reservation.findOne({
      where: {
        room_id: room.room_id,
        reservation_id: { [Op.ne]: reservation_id },
        status: "CHECKED_IN",
      },
      transaction: t,
    });

    if (activeCheckIn) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Room already has an active check-in",
        activeCheckIn,
      });
    }

    // Create room history entry
    await RoomHistory.create(
      {
        room_id: room.room_id,
        room_number: room.room_number,
        room_type: room.room_type,
        ac_no_ac: room.ac_no_ac,
        roomstatus: room.roomstatus,
        tariff: room.tariff,
        changedBy: req.user.id,
        reservation_id: reservation.reservation_id,
        changeTimestamp: new Date(),
      },
      { transaction: t }
    );

    // Update reservation status to CHECKED_IN
    await reservation.update(
      {
        status: "CHECKED_IN",
        actual_check_in_date: new Date(),
      },
      { transaction: t }
    );

    // Update room status to OCCUPIED
    await Room.update(
      {
        roomstatus: "OCCUPIED",
        updatedBy: req.user.id,
      },
      {
        where: { room_id: room.room_id },
        transaction: t,
      }
    );

    // Fetch updated reservation data
    const updatedReservation = await Reservation.findOne({
      where: { reservation_id },
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type", "roomstatus"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_name", "hotel_id"],
        },
      ],
      transaction: t,
    });

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Check-in successful",
      data: {
        reservation: updatedReservation,
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("Error during check-in:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process check-in",
      error: error.message,
    });
  }
};

export const updateCheckInTime = async (req, res) => {
  try {
    const { reservation_id, check_in_time } = req.body;

    // Validate required fields
    if (!reservation_id) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    if (!check_in_time) {
      return res.status(400).json({
        success: false,
        message: "Check-in time is required",
      });
    }

    // Find the reservation
    const reservation = await Reservation.findByPk(reservation_id);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    // Update the check-in time
    await reservation.update({
      check_in_time: check_in_time,
    });

    // Fetch the updated reservation with related data
    const updatedReservation = await Reservation.findByPk(reservation_id, {
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type", "roomstatus"],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Check-in time updated successfully",
      data: {
        reservation_id: updatedReservation.reservation_id,
        check_in_time: updatedReservation.check_in_time,
        check_in_date: updatedReservation.check_in_date,
        guest_name: `${updatedReservation.guest?.first_name || ""} ${
          updatedReservation.guest?.last_name || ""
        }`.trim(),
        room_number: updatedReservation.room?.room_number,
        status: updatedReservation.status,
      },
    });
  } catch (error) {
    console.error("Error updating check-in time:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update check-in time",
      error: error.message,
    });
  }
};

export const updateCheckOutTime = async (req, res) => {
  try {
    const { reservation_id, check_out_time, check_out_date } = req.body;

    // Validate required fields
    if (!reservation_id) {
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    if (!check_out_time) {
      return res.status(400).json({
        success: false,
        message: "Check-out time is required",
      });
    }

    // Find the reservation
    const reservation = await Reservation.findByPk(reservation_id);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found",
      });
    }

    // Calculate check_out_date if not provided
    let calculatedCheckOutDate = check_out_date;

    if (
      !calculatedCheckOutDate &&
      reservation.check_in_date &&
      reservation.number_of_nights
    ) {
      // Parse check_in_date and add number_of_nights
      const checkInDate = new Date(reservation.check_in_date);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(
        checkOutDate.getDate() + reservation.number_of_nights
      );

      // Format as YYYY-MM-DD
      calculatedCheckOutDate = checkOutDate.toISOString().split("T")[0];
    }

    // Update the check-out time and date
    const updateData = {
      check_out_time: check_out_time,
    };

    if (calculatedCheckOutDate) {
      updateData.check_out_date = calculatedCheckOutDate;
    }

    await reservation.update(updateData);

    // Fetch the updated reservation with related data
    const updatedReservation = await Reservation.findByPk(reservation_id, {
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type", "roomstatus"],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Check-out time updated successfully",
      data: {
        reservation_id: updatedReservation.reservation_id,
        check_out_time: updatedReservation.check_out_time,
        check_out_date: updatedReservation.check_out_date,
        guest_name: `${updatedReservation.guest?.first_name || ""} ${
          updatedReservation.guest?.last_name || ""
        }`.trim(),
        room_number: updatedReservation.room?.room_number,
        status: updatedReservation.status,
      },
    });
  } catch (error) {
    console.error("Error updating check-out time:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update check-out time",
      error: error.message,
    });
  }
};

export const getDashboardData = async (req, res) => {
  const hotel_id = req.user.hotel_id;
  try {
    const { role } = req.body;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let responseData = {
      metrics: {},
      employees: [],
      reservations: [],
    };

    switch (role) {
      case "ADMIN":
        const totalHotels = await Hotel.count();
        const totalUsers = await User.count();
        const activeHotels = await Hotel.count({
          where: { status: "Approved" },
        });
        const pendingApprovals = await Hotel.count({
          where: { status: "Pending" },
        });

        responseData.metrics = {
          totalHotels,
          totalUsers,
          activeHotels,
          pendingApprovals,
        };
        break;
      case "SUBADMIN":
        const totalHotelsS = await Hotel.count();
        const totalUsersS = await User.count();
        const activeHotelsS = await Hotel.count({
          where: { status: "Approved" },
        });
        const pendingApprovalsS = await Hotel.count({
          where: { status: "Pending" },
        });

        responseData.metrics = {
          totalHotels: totalHotelsS,
          totalUsers: totalUsersS,
          activeHotels: activeHotelsS,
          pendingApprovals: pendingApprovalsS,
        };
        break;

      case "HOTEL_ADMIN":
        const expectedArrivals = await Reservation.count({
          where: {
            hotel_id,
            status: "CONFIRMED",
            check_in_date: {
              [Op.gte]: today,
              [Op.lt]: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
          },
        });

        const expectedDepartures = await Reservation.count({
          where: {
            hotel_id,
            status: "CHECKED_IN",
            check_out_date: {
              [Op.gte]: today,
              [Op.lt]: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
          },
        });

        const occupiedRooms = await Room.count({
          where: {
            hotel_id,
            roomstatus: "OCCUPIED",
          },
        });

        const roomsToSell = await Room.count({
          where: {
            hotel_id,
            roomstatus: "AVAILABEL",
          },
        });

        responseData.metrics = {
          expectedArrivals,
          expectedDepartures,
          occupiedRooms,
          roomsToSell,
        };

        // Add employees data for HOTEL_ADMIN only
        if (role === "HOTEL_ADMIN") {
          const employees = await Employee.findAll({
            where: { hotel_id },
            attributes: ["EmployeeID", "EmployeeName", "role"],
            limit: 5,
          });
          responseData.employees = employees.map((employee) => ({
            id: employee.EmployeeID,
            name: employee.EmployeeName,
            role: employee.role,
            salaryStatus: "Pending",
          }));
        }
        break;

      case "RECEPTIONIST":
        const checkIns = await Reservation.count({
          where: {
            hotel_id,
            status: "CHECKED_IN",
          },
        });

        const checkOuts = await Reservation.count({
          where: {
            hotel_id,
            status: "CHECKED_OUT",
          },
        });

        const availableRooms = await Room.count({
          where: {
            hotel_id,
            roomstatus: "AVAILABEL",
          },
        });

        const pendingRequests = await Reservation.count({
          where: {
            hotel_id,
            status: "PENDING",
          },
        });

        responseData.metrics = {
          checkIns,
          checkOuts,
          availableRooms,
          pendingRequests,
        };
        break;
      case "MANAGER":
        const checkInsm = await Reservation.count({
          where: {
            hotel_id,
            status: "CHECKED_IN",
          },
        });

        const checkOutsm = await Reservation.count({
          where: {
            hotel_id,
            status: "CHECKED_OUT",
          },
        });

        const availableRoomsm = await Room.count({
          where: {
            hotel_id,
            roomstatus: "AVAILABEL",
          },
        });

        const pendingRequestsm = await Reservation.count({
          where: {
            hotel_id,
            status: "PENDING",
          },
        });

        responseData.metrics = {
          checkIns: checkInsm,
          checkOuts: checkOutsm,
          availableRooms: availableRoomsm,
          pendingRequests: pendingRequestsm,
        };
        break;

      case "FOOD AND BEVERAGE":
        const activeMenuItems = await HotelMenu.count({
          where: {
            hotel_id,
            isActive: true,
          },
        });

        const menuRevenue = await Customer.sum("totalCost", {
          where: {
            hotel_id,
          },
        });

        const latestOrders = await Customer.findAll({
          where: {
            hotel_id,
          },
          include: [
            {
              model: CustomerMenu,
              attributes: ["id", "quantity", "menuId"],
              include: [
                {
                  model: HotelMenu,
                  attributes: ["dish"],
                },
              ],
            },
          ],
          attributes: ["id", "name", "totalCost", "guest_id"],
          order: [["id", "DESC"]],
          limit: 5,
        });

        responseData.orders = latestOrders.map((order) => ({
          order_id: order.id,
          customer_name: order.name,
          room_number: order.room_number,
          items: order.CustomerMenus.map(
            (item) =>
              `${item.quantity}x ${item.HotelMenu?.dish || "Unknown Item"}`
          ).join(", "),
          total_cost: order.totalCost,
          status: "Completed",
        }));

        responseData.metrics = {
          activeMenuItems: activeMenuItems || 0,
          todayRevenue: menuRevenue || 0,
          totalMenuItems:
            (await HotelMenu.count({
              where: {
                hotel_id,
              },
            })) || 0,
          latestOrders: latestOrders.length,
        };

        responseData.orders = latestOrders.map((order) => ({
          order_id: order.id,
          customer_name: order.name,
          room_number: order.Guest?.Room?.room_number || "N/A",
          items: order.CustomerMenus.map(
            (item) =>
              `${item.quantity}x ${item.HotelMenu?.dish || "Unknown Item"}`
          ).join(", "),
          total_cost: order.totalCost,
          status: "Completed",
        }));

        responseData.menuItems = await HotelMenu.findAll({
          where: {
            hotel_id,
            isActive: true,
          },
          attributes: ["id", "type", "dish", "cost"],
          limit: 5,
          order: [["id", "DESC"]],
        });
        break;

      case "SPA":
        const todayAppointments = await SpaAppointment.count({
          where: {
            hotel_id,
            appointment_time: {
              [Op.gte]: today,
              [Op.lt]: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
          },
        });

        const totalSlots = 10; // Define total available slots per day
        const availableSlots = totalSlots - todayAppointments;

        const totalServices = await SpaService.count({
          where: { hotel_id },
        });

        const todayRevenue = await SpaAppointment.findAll({
          where: {
            hotel_id,
            appointment_time: {
              [Op.gte]: today,
              [Op.lt]: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
            status: "COMPLETED",
          },
          include: [
            {
              model: SpaService,
              attributes: ["price"],
            },
          ],
        }).then((appointments) =>
          appointments.reduce(
            (sum, appointment) =>
              sum + Number(appointment.SpaService?.price || 0),
            0
          )
        );

        responseData.metrics = {
          todayAppointments,
          availableSlots,
          totalServices,
          todayRevenue,
        };

        responseData.appointments = await SpaAppointment.findAll({
          where: {
            hotel_id,
            appointment_time: {
              [Op.gte]: today,
            },
          },
          include: [
            {
              model: SpaService,
            },
          ],
          limit: 5,
          order: [["appointment_time", "ASC"]],
        });
        break;
    }

    // Common reservations data for relevant roles
    if (["ADMIN", "HOTEL_ADMIN", "RECEPTIONIST", "MANAGER"].includes(role)) {
      responseData.reservations = await Reservation.findAll({
        where: { hotel_id },
        include: [
          {
            model: Guest,
            as: "guest",
            attributes: ["first_name", "last_name", "mobile_number", "email"],
          },
          {
            model: Room,
            as: "room",
            attributes: ["room_number", "room_type", "roomstatus"],
          },
          {
            model: Hotel,
            as: "hotel",
            attributes: ["hotel_name", "hotel_id"],
          },
        ],
        order: [["reservation_id", "DESC"]],
        limit: 5,
      });
    }

    return res.status(200).json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching dashboard data",
      error: error.message,
    });
  }
};

// Get active reservations for room selection
export const getActiveReservations = async (req, res) => {
  try {
    const { hotel_id } = req.body;
    const user = req.user;

    // Use hotel_id from request body or user's hotel_id
    const targetHotelId = hotel_id || user.hotel_id;

    if (!targetHotelId) {
      return res.status(400).json({
        success: false,
        message: "Hotel ID is required",
      });
    }

    // Get active reservations (CONFIRMED, CHECKED_IN status)
    const activeReservations = await Reservation.findAll({
      where: {
        hotel_id: targetHotelId,
        status: {
          [Op.in]: ["CONFIRMED", "CHECKED_IN"],
        },
      },
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_number", "room_type", "roomstatus"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_name", "hotel_id"],
        },
      ],
      order: [["reservation_id", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      reservations: activeReservations,
    });
  } catch (error) {
    console.error("Error fetching active reservations:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching active reservations",
      error: error.message,
    });
  }
};

export const getReservationsByDateRange = async (req, res) => {
  try {
    const { hotel_id, start_date, end_date } = req.body;
    const user = req.user;

    // Use hotel_id from request body or user's hotel_id
    const targetHotelId = hotel_id || user.hotel_id;

    // Validate required parameters
    if (!targetHotelId) {
      return res.status(400).json({
        success: false,
        message: "Hotel ID is required",
      });
    }

    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: "Start date and end date are required",
      });
    }

    // Parse dates
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    // Validate date format
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid date format. Please provide dates in YYYY-MM-DD format",
      });
    }

    // Set end date to end of day
    endDate.setHours(23, 59, 59, 999);

    console.log(
      `Fetching reservations for hotel ${targetHotelId} from ${startDate} to ${endDate}`
    );

    // Fetch reservations within date range based on check_in_date
    const reservations = await Reservation.findAll({
      where: {
        hotel_id: targetHotelId,
        check_in_date: {
          [Op.between]: [
            startDate.toISOString().split("T")[0],
            endDate.toISOString().split("T")[0],
          ],
        },
      },
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: [
            "guest_id",
            "first_name",
            "last_name",
            "mobile_number",
            "email",
            "gender",
            "date_of_birth",
            "age",
            "address",
            "nationality",
            "arrive_from",
            "departure_to",
            "purpose_of_visit",
            "business_source",
            "company_name",
            "pax_guests",
          ],
          include: [
            {
              model: GuestPartner,
              as: "partners",
              required: false,
              attributes: [
                "partner_id",
                "name",
                "mobile_number",
                "gender",
                "relationship",
                "id_proof_type",
                "id_proof_front",
                "id_proof_back",
                "partner_photo",
              ],
            },
          ],
        },
        {
          model: Room,
          as: "room",
          attributes: [
            "room_id",
            "room_number",
            "room_type",
            "roomstatus",
            "ac_no_ac",
            "tariff",
          ],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_name", "hotel_id"],
        },
      ],
      attributes: [
        "reservation_id",
        "guest_id",
        "room_id",
        "hotel_id",
        "guest_name",
        "check_in_date",
        "check_in_time",
        "check_out_date",
        "check_out_time",
        "number_of_nights",
        "room_type",
        "ac_non_ac",
        "tariff_charges",
        "food_charges",
        "no_of_beds",
        "discount",
        "payment_mode",
        "remark",
        "guest_type",
        "id_proof_type",
        "id_proof_front",
        "id_proof_back",
        "guest_photo",
        "status",
        "booking_source",
        "package",
        "extrabedcharges",
        "additional_Note",
        "Amount_Advance",
        "Amount_Status",
        "createdAt",
        "updatedAt",
      ],
      order: [["check_in_date", "ASC"]],
    });

    console.log(`Found ${reservations.length} reservations`);

    // Extract reservation IDs to fetch billing details
    const reservationIds = reservations.map((res) => res.reservation_id);

    // Fetch billing details for all reservations
    const billings =
      reservationIds.length > 0
        ? await Billing.findAll({
            where: {
              reservation_id: {
                [Op.in]: reservationIds,
              },
              hotel_id: targetHotelId,
            },
          })
        : [];

    // Create a map of reservation_id to billing for quick lookup
    const billingMap = new Map();
    billings.forEach((billing) => {
      const billingData = billing.toJSON();
      billingMap.set(billingData.reservation_id, billingData);
    });

    // Transform reservation data for better response structure
    const transformedReservations = reservations.map((reservation) => {
      const reservationData = reservation.toJSON();
      const billingData =
        billingMap.get(reservationData.reservation_id) || null;

      return {
        reservation_details: {
          reservation_id: reservationData.reservation_id,
          check_in_date: reservationData.check_in_date,
          check_in_time: reservationData.check_in_time,
          check_out_date: reservationData.check_out_date,
          check_out_time: reservationData.check_out_time,
          number_of_nights: reservationData.number_of_nights,
          status: reservationData.status,
          tariff_charges: reservationData.tariff_charges,
          food_charges: reservationData.food_charges,
          discount: reservationData.discount,
          payment_mode: reservationData.payment_mode,
          remark: reservationData.remark,
          guest_type: reservationData.guest_type,
          package: reservationData.package,
          extrabedcharges: reservationData.extrabedcharges,
          id_proof_type: reservationData.id_proof_type,
          id_proof_front: reservationData.id_proof_front,
          id_proof_back: reservationData.id_proof_back,
          guest_photo: reservationData.guest_photo,
          booking_source: reservationData.booking_source,
          additional_Note: reservationData.additional_Note,
          Amount_Advance: reservationData.Amount_Advance,
          Amount_Status: reservationData.Amount_Status,
          created_at: reservationData.createdAt,
          updated_at: reservationData.updatedAt,
          no_of_beds: reservationData.no_of_beds,
          ac_non_ac: reservationData.ac_non_ac,
        },
        guest_details: {
          guest_id: reservationData.guest?.guest_id,
          guest_name: `${reservationData.guest?.first_name || ""} ${
            reservationData.guest?.last_name || ""
          }`.trim(),
          mobile_number: reservationData.guest?.mobile_number,
          email: reservationData.guest?.email,
          gender: reservationData.guest?.gender,
          date_of_birth: reservationData.guest?.date_of_birth,
          age: reservationData.guest?.age,
          address: reservationData.guest?.address,
          nationality: reservationData.guest?.nationality,
          arrive_from: reservationData.guest?.arrive_from,
          departure_to: reservationData.guest?.departure_to,
          purpose_of_visit: reservationData.guest?.purpose_of_visit,
          business_source: reservationData.guest?.business_source,
          company_name: reservationData.guest?.company_name,
          pax_guests: reservationData.guest?.pax_guests,
          partners: reservationData.guest?.partners || [],
        },
        room_details: {
          room_id: reservationData.room?.room_id,
          room_number: reservationData.room?.room_number,
          room_type: reservationData.room?.room_type,
          room_status: reservationData.room?.roomstatus,
          ac_non_ac: reservationData.room?.ac_no_ac,
          tariff: reservationData.room?.tariff,
        },
        hotel_details: {
          hotel_id: reservationData.hotel?.hotel_id,
          hotel_name: reservationData.hotel?.hotel_name,
        },
        billing_details: billingData
          ? {
              id: billingData.id,
              reservation_id: billingData.reservation_id,
              guest_id: billingData.guest_id,
              room_charges: billingData.room_charges,
              room_gst: billingData.room_gst,
              total_room_amount: billingData.total_room_amount,
              food_charges: billingData.food_charges,
              food_gst: billingData.food_gst,
              total_food_amount: billingData.total_food_amount,
              spa_charges: billingData.spa_charges,
              spa_gst: billingData.spa_gst,
              add_on_charges: billingData.add_on_charges,
              total_spa_amount: billingData.total_spa_amount,
              total_gst_amount: billingData.total_gst_amount,
              subtotal: billingData.subtotal,
              discount: billingData.discount,
              final_amount: billingData.final_amount,
              status: billingData.status,
              payment_mode: billingData.payment_mode,
              additional_note: billingData.additional_note,
              hotel_id: billingData.hotel_id,
              pending_amount: billingData.pending_amount,
              pendin_received_amount: billingData.pendin_received_amount,
              pending_received_date: billingData.pending_received_date,
              invoice_number: billingData.invoice_number,
              createdBy: billingData.createdBy,
              updatedBy: billingData.updatedBy,
              created_at: billingData.createdAt,
              updated_at: billingData.updatedAt,
            }
          : null,
      };
    });

    // Calculate summary statistics
    const summary = {
      totalReservations: transformedReservations.length,
      totalRevenue: transformedReservations.reduce(
        (sum, res) => sum + (res.reservation_details.tariff_charges || 0),
        0
      ),
      totalFoodCharges: transformedReservations.reduce(
        (sum, res) => sum + (res.reservation_details.food_charges || 0),
        0
      ),
      totalDiscount: transformedReservations.reduce(
        (sum, res) => sum + (res.reservation_details.discount || 0),
        0
      ),
      statusBreakdown: {
        PENDING: transformedReservations.filter(
          (r) => r.reservation_details.status === "PENDING"
        ).length,
        CONFIRMED: transformedReservations.filter(
          (r) => r.reservation_details.status === "CONFIRMED"
        ).length,
        CHECKED_IN: transformedReservations.filter(
          (r) => r.reservation_details.status === "CHECKED_IN"
        ).length,
        CHECKED_OUT: transformedReservations.filter(
          (r) => r.reservation_details.status === "CHECKED_OUT"
        ).length,
        CANCELLED: transformedReservations.filter(
          (r) => r.reservation_details.status === "CANCELLED"
        ).length,
      },
    };

    return res.status(200).json({
      success: true,
      message: "Reservations fetched successfully",
      dateRange: {
        startDate: start_date,
        endDate: end_date,
      },
      summary: summary,
      reservations: transformedReservations,
    });
  } catch (error) {
    console.error("Error fetching reservations by date range:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch reservations",
      error: error.message,
    });
  }
};
