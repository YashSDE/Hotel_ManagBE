import { Op } from "sequelize";
import SpaBilling from "../models/spaBilling.js";
import Customer from "../models/customer.js";
import SpaService from "../models/SpaService.js";
import Hotel from "../models/hotel.js";
import sequelize from "../config/database.js";
import Guest from "../models/guest.js";
import {
  generateNextInvoiceNumber,
  formatInvoiceNumber,
} from "../utils/invoiceNumbering.js";

/**
 * Create a new spa billing record
 */
export const createSpaBilling = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      customer_id,
      service_id,
      therapist_name,
      time,
      gst_percentage,
      subtotal,
      discount = 0,
      final_amount,
      appointment_id,
    } = req.body;

    const hotel_id = req.hotelId || req.body.hotel_id;

    // Validate required fields
    if (!customer_id || !service_id || !therapist_name || !time) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Customer ID, service ID, therapist name, and time are required",
      });
    }

    // Check if customer exists
    let customer = await Customer.findByPk(customer_id, { transaction: t });

    if (!customer) {
      // Check if this is a guest in the hotel
      const guest = await Guest.findOne({
        where: {
          guest_id: customer_id,
          hotel_id: hotel_id,
        },
        transaction: t,
      });

      if (guest) {
        // Create a new customer record based on the guest
        customer = await Customer.create(
          {
            name: `${guest.first_name} ${guest.last_name}`,
            mobileNumber: guest.mobile_number,
            totalCost: 0,
            guest_id: guest.guest_id,
            hotel_id: hotel_id,
          },
          { transaction: t }
        );

        console.log("Created new customer from guest:", customer.id);
      } else {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: "Customer not found and no matching guest found",
        });
      }
    }

    // Check if service exists
    const service = await SpaService.findByPk(service_id, { transaction: t });
    if (!service) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Spa service not found",
      });
    }

    // Calculate billing amounts if not provided
    let calculatedSubtotal = subtotal;
    let calculatedFinalAmount = final_amount;
    let calculatedGstPercentage = gst_percentage;

    if (!calculatedSubtotal) {
      calculatedSubtotal = service.price;
    }

  
const gstPercentage =
  service?.gst !== null && service?.gst !== undefined
    ? Number(service.gst)
    : 0;

calculatedGstPercentage =
  gst_percentage !== undefined && gst_percentage !== null
    ? Number(gst_percentage)
    : gstPercentage;


    if (!calculatedFinalAmount) {
      const gstAmount = calculatedSubtotal * (calculatedGstPercentage / 100);
      const amountAfterDiscount = calculatedSubtotal - discount;
      calculatedFinalAmount = amountAfterDiscount + gstAmount;
    }

    // Generate invoice number for spa bill
    const nextInvoiceNumber = await generateNextInvoiceNumber("spa", hotel_id);
    const formattedInvoiceNumber = formatInvoiceNumber(
      nextInvoiceNumber,
      "spa",
      hotel_id
    );

    // Create spa billing record
    const billingData = {
      customer_id: customer.id, // Use the customer.id to ensure it exists
      service_id,
      therapist_name,
      time: new Date(time),
      gst_percentage: calculatedGstPercentage,
      subtotal: calculatedSubtotal,
      discount: discount,
      final_amount: calculatedFinalAmount,
      hotel_id,
      appointment_id: appointment_id || null,
      invoice_number: formattedInvoiceNumber,
    };

    const spaBilling = await SpaBilling.create(billingData, { transaction: t });

    // Update customer's total cost
    customer.totalCost += calculatedFinalAmount;
    await customer.save({ transaction: t });

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Spa billing created successfully",
      data: spaBilling,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error creating spa billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create spa billing",
      error: error.message,
    });
  }
};

/**
 * Get spa billing by ID
 */
export const getSpaBillingById = async (req, res) => {
  try {
    const { id } = req.params;

    const spaBilling = await SpaBilling.findByPk(id, {
      include: [
        {
          model: Customer,
          as: "customer",
          attributes: ["id", "name", "mobileNumber"],
        },
        {
          model: SpaService,
          as: "service",
          attributes: ["id", "name", "description", "price", "duration"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_id", "hotel_name", "gst_number"],
        },
      ],
    });

    if (!spaBilling) {
      return res.status(404).json({
        success: false,
        message: "Spa billing not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: spaBilling,
    });
  } catch (error) {
    console.error("Error fetching spa billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch spa billing",
      error: error.message,
    });
  }
};

/**
 * Get all spa billings for a customer
 */
export const getCustomerSpaBillings = async (req, res) => {
  try {
    const { customer_id } = req.params;

    const spaBillings = await SpaBilling.findAll({
      where: { customer_id },
      include: [
        {
          model: SpaService,
          as: "service",
          attributes: ["id", "service_name", "duration", "price"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: spaBillings,
    });
  } catch (error) {
    console.error("Error fetching customer spa billings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch spa billings",
      error: error.message,
    });
  }
};

/**
 * Get all spa billings for a hotel
 */
export const getHotelSpaBillings = async (req, res) => {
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
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;
    const customer_id = req.query.customer_id;
    const therapist_name = req.query.therapist_name;

    // Build where clause
    const whereClause = { hotel_id };
    if (customer_id) {
      whereClause.customer_id = customer_id;
    }
    if (therapist_name) {
      whereClause.therapist_name = {
        [Op.iLike]: `%${therapist_name}%`,
      };
    }
    if (startDate && endDate) {
      whereClause.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    }

    const { count, rows } = await SpaBilling.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Customer,
          as: "customer",
          attributes: ["id", "name", "mobileNumber"],
        },
        {
          model: SpaService,
          as: "service",
          attributes: ["id", "name", "description", "price", "duration"],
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
        spaBillings: rows,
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
    console.error("Error fetching hotel spa billings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch spa billings",
      error: error.message,
    });
  }
};

/**
 * Update spa billing record
 */
export const updateSpaBilling = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { id } = req.params;
    const {
      customer_id,
      service_id,
      therapist_name,
      time,
      gst_percentage,
      subtotal,
      discount = 0,
      final_amount,
    } = req.body;

    const hotel_id = req.hotelId || req.body.hotel_id;

    // Find existing spa billing
    const existingBilling = await SpaBilling.findByPk(id, { transaction: t });
    if (!existingBilling) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Spa billing not found",
      });
    }

    // Calculate billing amounts if not provided
    // Check if values are explicitly provided (using !== undefined to handle 0 values)
    let calculatedSubtotal =
      subtotal !== undefined ? subtotal : existingBilling.subtotal;
    let calculatedGstPercentage =
      gst_percentage !== undefined
        ? gst_percentage
        : existingBilling.gst_percentage;
    let calculatedFinalAmount = final_amount;

    // Recalculate final amount if subtotal, discount, or gst_percentage has changed
    const subtotalChanged =
      subtotal !== undefined && subtotal !== existingBilling.subtotal;
    const discountChanged = discount !== existingBilling.discount;
    const gstChanged =
      gst_percentage !== undefined &&
      gst_percentage !== existingBilling.gst_percentage;

    if (
      !calculatedFinalAmount ||
      subtotalChanged ||
      discountChanged ||
      gstChanged
    ) {
      const gstAmount =
        ((calculatedSubtotal - discount) * calculatedGstPercentage) / 100;
      calculatedFinalAmount = calculatedSubtotal - discount + gstAmount;
    }

    // Update spa billing record
    const updatedBilling = await existingBilling.update(
      {
        customer_id:
          customer_id !== undefined ? customer_id : existingBilling.customer_id,
        service_id:
          service_id !== undefined ? service_id : existingBilling.service_id,
        therapist_name:
          therapist_name !== undefined
            ? therapist_name
            : existingBilling.therapist_name,
        time: time !== undefined ? new Date(time) : existingBilling.time,
        gst_percentage: calculatedGstPercentage,
        subtotal: calculatedSubtotal,
        discount: discount !== undefined ? discount : existingBilling.discount,
        final_amount: calculatedFinalAmount,
        hotel_id: hotel_id || existingBilling.hotel_id,
      },
      { transaction: t }
    );

    // Update customer's total cost if amount changed
    if (calculatedFinalAmount !== existingBilling.final_amount) {
      const customer = await Customer.findByPk(existingBilling.customer_id, {
        transaction: t,
      });
      if (customer) {
        customer.totalCost =
          customer.totalCost -
          existingBilling.final_amount +
          calculatedFinalAmount;
        await customer.save({ transaction: t });
      }
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Spa billing updated successfully",
      data: updatedBilling,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error updating spa billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update spa billing",
      error: error.message,
    });
  }
};

// Get Spa Billing by Appointment ID (single source of truth)
export const getSpaBillingByAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const billing = await SpaBilling.findOne({
      where: { appointment_id: appointmentId },
      order: [["createdAt", "DESC"]],
    });

    if (!billing) {
      return res.status(404).json({
        success: false,
        message: "No billing found for this appointment",
      });
    }

    res.json({
      success: true,
      data: billing,
    });
  } catch (error) {
    console.error("Error fetching billing by appointment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch spa billing",
    });
  }
};
