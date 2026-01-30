import { Op } from "sequelize";
import Billing from "../models/billDetail.js";
import Reservation from "../models/reservation.js";
import Guest from "../models/guest.js";
import Hotel from "../models/hotel.js";
import Room from "../models/room.js";
import Customer from "../models/customer.js";
import CustomerMenu from "../models/customermenuitem.js";
import HotelMenu from "../models/hotelmenu.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaService from "../models/SpaService.js";
import sequelize from "../config/database.js";
import User from "../models/user.js";
import { generateNextInvoiceNumber, formatInvoiceNumber } from "../utils/invoiceNumbering.js";

/**
 * Create a new billing record for a reservation
 */
export const createBilling = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      reservation_id,
      room_charges,
      food_charges,
      spa_charges,
      add_on_charges,
      discount,
      payment_mode,
      additional_note,
      room_gst,
      total_room_amount,
      food_gst,
      total_food_amount,
      spa_gst,
      total_spa_amount,
      total_gst_amount,
      subtotal,
      final_amount,
      pending_amount,
    } = req.body;

    // Validate required fields
    if (!reservation_id) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Reservation ID is required",
      });
    }

    // Get reservation details
    const reservation = await Reservation.findOne({
      where: { reservation_id },
      include: [
        {
          model: Guest,
          as: "guest",
          attributes: ["guest_id", "first_name", "last_name"],
        },
        {
          model: Room,
          as: "room",
          attributes: ["room_id", "room_number", "tariff"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: [
            "hotel_id",
            "hotel_name",
            "gst_percentage",
            "gst_number",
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

    // Check if billing already exists for this reservation
    const existingBilling = await Billing.findOne({
      where: { reservation_id },
      transaction: t,
    });

    if (existingBilling) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Billing already exists for this reservation",
        data: existingBilling,
      });
    }

    // Generate invoice number for checkout bill
    const nextInvoiceNumber = await generateNextInvoiceNumber('checkout', reservation.hotel.hotel_id);
    const formattedInvoiceNumber = formatInvoiceNumber(nextInvoiceNumber, 'checkout', reservation.hotel.hotel_id);

    // Create billing record
    const billing = await Billing.create(
      {
        reservation_id,
        guest_id: reservation.guest.guest_id,
        room_charges,
        room_gst,
        total_room_amount,
        food_charges,
        food_gst,
        total_food_amount,
        spa_charges,
        spa_gst,
        total_spa_amount,
        add_on_charges: add_on_charges || 0,
        total_gst_amount,
        subtotal,
        discount: discount || 0,
        final_amount,
        status: "PENDING",
        payment_mode: payment_mode || null,
        additional_note: additional_note || null,
        hotel_id: reservation.hotel.hotel_id,
        pending_amount: pending_amount || 0,
        invoice_number: formattedInvoiceNumber,
      },
      { transaction: t }
    );

    // Update reservation Amount_Status based on pending amount
    const pendingAmt = Number(pending_amount) || 0;
    if (pendingAmt > 0) {
      // There's a pending amount, so payment is partial
      await reservation.update(
        { Amount_Status: "PARTIALLY_PENDING" },
        { transaction: t }
      );
    } else {
      // No pending amount means fully paid
      await reservation.update({ Amount_Status: "PAID" }, { transaction: t });
    }

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Billing created successfully",
      data: billing,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error creating billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create billing",
      error: error.message,
    });
  }
};

/**
 * Get billing by ID
 */
export const getBillingById = async (req, res) => {
  try {
    const { id } = req.params;

    const billing = await Billing.findByPk(id, {
      include: [
        {
          model: Reservation,
          as: "reservation",
          include: [
            {
              model: Room,
              as: "room",
              attributes: [
                "room_id",
                "room_number",
                "room_type",
                "tariff", // for rate_per_night
              ],
            },
            {
              model: Hotel,
              as: "hotel",
              attributes: [
                "hotel_name",
                "gst_number",
                "address",
                "gst_percentage",
                "hotel_image",
              ],
              include: [
                {
                  model: User,
                  as: "owner",
                },
              ],
            },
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
            "address",
            "vehicle_number",
            "arrive_from",
            "departure_to",
          ],
        },
      ],
    });

    if (!billing) {
      return res.status(404).json({
        success: false,
        message: "Billing not found",
      });
    }

    // Format the data to match frontend requirements
    const formattedData = {
      ...billing.toJSON(),
      guest_details: {
        name: `${billing.guest.first_name} ${billing.guest.last_name}`,
        mobile: billing.guest.mobile_number,
        email: billing.guest.email,
        address: billing.guest.address,
        vehicle_number: billing.guest.vehicle_number,
        arrive_from: billing.guest.arrive_from,
        departure_to: billing.guest.departure_to,
      },
      latest_details: {
        room: {
          reservation_id: billing.reservation_id,
          room_number: billing.reservation.room?.room_number || "",
          room_type: billing.reservation.room?.room_type || "",
          rate_per_night: billing.reservation.room?.tariff || 0,
          nights: billing.reservation.number_of_nights || 0,
          check_in: billing.reservation.check_in_date,
          check_out: billing.reservation.check_out_date,
        },
      },
      // Billing amounts for the table
      billing_details: {
        room_charges: {
          base_amount: billing.room_charges || 0,
          gst_amount: billing.room_gst || 0,
          total: billing.total_room_amount || 0,
        },
        food_charges: {
          base_amount: billing.food_charges || 0,
          gst_amount: billing.food_gst || 0,
          total: billing.total_food_amount || 0,
        },
        spa_charges: {
          base_amount: billing.spa_charges || 0,
          gst_amount: billing.spa_gst || 0,
          total: billing.total_spa_amount || 0,
        },
        subtotal: billing.subtotal || 0,
        total_gst: billing.total_gst_amount || 0,
        discount: billing.discount || 0,
        Amount_Advance: billing.reservation.Amount_Advance || 0,
        final_amount: billing.final_amount || 0,
        pending_amount: billing.pending_amount || 0,
        payment_mode: billing.payment_mode || "",
      },
    };

    return res.status(200).json({
      success: true,
      data: formattedData,
    });
  } catch (error) {
    console.error("Error fetching billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch billing",
      error: error.message,
    });
  }
};

/**
 * Get billing by reservation ID
 */
export const getBillingByReservationId = async (req, res) => {
  try {
    const { reservation_id } = req.params;

    const billing = await Billing.findOne({
      where: { reservation_id },
      include: [
        {
          model: Reservation,
          as: "reservation",
          include: [
            {
              model: Room,
              as: "room",
              attributes: ["room_number", "room_type"],
            },
            {
              model: Hotel,
              as: "hotel",
              attributes: ["hotel_name", "gst_number"],
            },
          ],
        },
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number", "email"],
        },
      ],
    });

    if (!billing) {
      return res.status(404).json({
        success: false,
        message: "Billing not found for this reservation",
      });
    }

    return res.status(200).json({
      success: true,
      data: billing,
    });
  } catch (error) {
    console.error("Error fetching billing by reservation:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch billing",
      error: error.message,
    });
  }
};

/**
 * Get all billings for a hotel
 */
export const getHotelBillings = async (req, res) => {
  try {
    const hotel_id = req.hotelId || req.body.hotel_id;

    if (!hotel_id) {
      return res.status(400).json({
        success: false,
        message: "Hotel ID is required",
      });
    }

    // Pagination parameters
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = (page - 1) * limit;

    // Filters
    const status = req.query.status;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    // Build where clause
    const whereClause = { hotel_id };
    if (status) {
      whereClause.status = status;
    }
    if (startDate && endDate) {
      whereClause.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    }

    const { count, rows } = await Billing.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Reservation,
          as: "reservation",
          include: [
            {
              model: Room,
              as: "room",
              attributes: ["room_number", "room_type"],
            },
          ],
        },
        {
          model: Guest,
          as: "guest",
          attributes: ["first_name", "last_name", "mobile_number"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      data: {
        billings: rows,
        pagination: {
          total: count,
          totalPages,
          currentPage: page,
          limit,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching hotel billings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch billings",
      error: error.message,
    });
  }
};

export const updatePendingPayment = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { reservation_id, received_amount, payment_mode, additional_note } =
      req.body;

    // Validate required fields
    if (!reservation_id || !received_amount) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Reservation ID and received amount are required",
      });
    }

    // Validate received amount is positive
    const receivedAmt = Number(received_amount);
    if (receivedAmt <= 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Received amount must be greater than 0",
      });
    }

    // Find billing record for the reservation
    const billing = await Billing.findOne({
      where: { reservation_id },
      transaction: t,
    });

    if (!billing) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Billing record not found for this reservation",
      });
    }

    // Get current pending amount
    const currentPendingAmount = Number(billing.pending_amount) || 0;
    const currentReceivedAmount = Number(billing.pendin_received_amount) || 0;

    // Check if there's any pending amount
    if (currentPendingAmount <= 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "No pending amount found for this reservation",
      });
    }

    // Check if received amount exceeds pending amount
    if (receivedAmt > currentPendingAmount) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Received amount (${receivedAmt}) cannot be greater than pending amount (${currentPendingAmount})`,
      });
    }

    // Calculate new values
    const newPendingAmount = currentPendingAmount - receivedAmt;
    const newReceivedAmount = currentReceivedAmount + receivedAmt;

    // Update billing record
    const updatedBilling = await billing.update(
      {
        pending_amount: newPendingAmount,
        pendin_received_amount: newReceivedAmount,
        pending_received_date: new Date(),
        payment_mode: payment_mode || billing.payment_mode,
        additional_note: additional_note || billing.additional_note,
        // Update status based on remaining pending amount
        status: newPendingAmount > 0 ? "PARTIALLY_PAID" : "PAID",
      },
      { transaction: t }
    );

    // Get reservation to update Amount_Status
    const reservation = await Reservation.findByPk(reservation_id, {
      transaction: t,
    });

    if (reservation) {
      // Update reservation Amount_Status based on new pending amount
      if (newPendingAmount > 0) {
        await reservation.update(
          { Amount_Status: "PARTIALLY_PENDING" },
          { transaction: t }
        );
      } else {
        await reservation.update({ Amount_Status: "PAID" }, { transaction: t });
      }
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Pending payment updated successfully",
      data: {
        reservation_id,
        previous_pending_amount: currentPendingAmount,
        received_amount: receivedAmt,
        new_pending_amount: newPendingAmount,
        total_received_amount: newReceivedAmount,
        status: updatedBilling.status,
        updated_at: updatedBilling.updatedAt,
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("Error updating pending payment:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update pending payment",
      error: error.message,
    });
  }
};
