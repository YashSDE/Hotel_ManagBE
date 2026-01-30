import { Op } from "sequelize";
import FoodBilling from "../models/foodBilling.js";
import Customer from "../models/customer.js";
import HotelMenu from "../models/hotelmenu.js";
import Hotel from "../models/hotel.js";
import sequelize from "../config/database.js";
import {
  generateNextInvoiceNumber,
  formatInvoiceNumber,
} from "../utils/invoiceNumbering.js";

/**
 * Create a new food billing record
 */
export const createFoodBilling = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      customer_id,
      dish_id,
      quantity,
      gst_percentage,
      subtotal,
      discount = 0,
      final_amount,
      reservation_id,
      billing_status = "PENDING",
    } = req.body;

    const hotel_id = req.hotelId || req.body.hotel_id;

    // Validate required fields
    if (!customer_id || !dish_id || !quantity) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Customer ID, dish ID, and quantity are required",
      });
    }

    // Validate billing status if provided
    const validBillingStatuses = [
      "PENDING",
      "PAID",
      "PARTIALLY_PAID",
      "CANCELLED",
    ];
    if (billing_status && !validBillingStatuses.includes(billing_status)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Invalid billing status. Must be one of: PENDING, PAID, PARTIALLY_PAID, CANCELLED",
      });
    }

    // Check if customer exists
    const customer = await Customer.findByPk(customer_id, { transaction: t });
    if (!customer) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Check if dish exists
    const dish = await HotelMenu.findByPk(dish_id, { transaction: t });
    if (!dish) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    // Calculate billing amounts if not provided
    let calculatedSubtotal = subtotal;
    let calculatedFinalAmount = final_amount;
    let calculatedGstPercentage = gst_percentage;

    if (!calculatedSubtotal) {
      calculatedSubtotal = dish.cost * quantity;
    }

    if (!calculatedGstPercentage) {
      // Get hotel GST percentage
      const hotel = await Hotel.findByPk(hotel_id, { transaction: t });
      calculatedGstPercentage = hotel ? hotel.gst_percentage : 18; // Default to 18% if not found
    }

    if (!calculatedFinalAmount) {
      const gstAmount =
        (calculatedSubtotal - discount) * (calculatedGstPercentage / 100);
      calculatedFinalAmount = calculatedSubtotal - discount + gstAmount;
    }

    // Generate invoice number for restaurant bill
    const nextInvoiceNumber = await generateNextInvoiceNumber(
      "restaurant",
      hotel_id
    );
    const formattedInvoiceNumber = formatInvoiceNumber(
      nextInvoiceNumber,
      "restaurant",
      hotel_id
    );

    // Create food billing record
    const foodBilling = await FoodBilling.create(
      {
        customer_id,
        dish_id,
        quantity,
        gst_percentage: calculatedGstPercentage,
        subtotal: calculatedSubtotal,
        discount: discount,
        final_amount: calculatedFinalAmount,
        hotel_id,
        reservation_id: reservation_id || null,
        invoice_number: formattedInvoiceNumber,
        billing_status,
      },
      { transaction: t }
    );

    // Update customer's total cost
    customer.totalCost += calculatedFinalAmount;
    await customer.save({ transaction: t });

    await t.commit();

    return res.status(201).json({
      success: true,
      message: "Food billing created successfully",
      data: foodBilling,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error creating food billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create food billing",
      error: error.message,
    });
  }
};

/**
 * Get food billing by ID
 */
export const getFoodBillingById = async (req, res) => {
  try {
    const { id } = req.params;

    const foodBilling = await FoodBilling.findByPk(id, {
      include: [
        {
          model: Customer,
          as: "customer",
          attributes: ["id", "name", "mobileNumber"],
        },
        {
          model: HotelMenu,
          as: "dish",
          attributes: ["id", "dish", "type", "cost"],
        },
        {
          model: Hotel,
          as: "hotel",
          attributes: ["hotel_id", "hotel_name", "gst_number"],
        },
      ],
    });

    if (!foodBilling) {
      return res.status(404).json({
        success: false,
        message: "Food billing not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: foodBilling,
    });
  } catch (error) {
    console.error("Error fetching food billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch food billing",
      error: error.message,
    });
  }
};

/**
 * Get all food billings for a customer
 */
export const getCustomerFoodBillings = async (req, res) => {
  try {
    const { customer_id } = req.params;

    const foodBillings = await FoodBilling.findAll({
      where: { customer_id },
      include: [
        {
          model: HotelMenu,
          as: "dish",
          attributes: ["id", "dish", "type", "cost"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: foodBillings,
    });
  } catch (error) {
    console.error("Error fetching customer food billings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch food billings",
      error: error.message,
    });
  }
};

/**
 * Get all food billings for a hotel
 */
export const getHotelFoodBillings = async (req, res) => {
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

    // Build where clause
    const whereClause = { hotel_id };
    if (customer_id) {
      whereClause.customer_id = customer_id;
    }
    if (startDate && endDate) {
      whereClause.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    }

    const { count, rows } = await FoodBilling.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Customer,
          as: "customer",
          attributes: ["id", "name", "mobileNumber"],
        },
        {
          model: HotelMenu,
          as: "dish",
          attributes: ["id", "dish", "type", "cost"],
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
        foodBillings: rows,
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
    console.error("Error fetching hotel food billings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch food billings",
      error: error.message,
    });
  }
};

/**
 * Update an existing food billing record
 */
export const updateFoodBilling = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { id } = req.params;
    const {
      customer_id,
      dish_id,
      quantity,
      gst_percentage,
      subtotal,
      discount = 0,
      final_amount,
      reservation_id,
    } = req.body;

    const hotel_id = req.hotelId || req.body.hotel_id;

    // Find the existing food billing record
    const existingBilling = await FoodBilling.findByPk(id, { transaction: t });
    if (!existingBilling) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Food billing not found",
      });
    }

    // Validate required fields
    if (!customer_id || !dish_id || !quantity) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Customer ID, dish ID, and quantity are required",
      });
    }

    // Check if customer exists
    const customer = await Customer.findByPk(customer_id, { transaction: t });
    if (!customer) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Check if dish exists
    const dish = await HotelMenu.findByPk(dish_id, { transaction: t });
    if (!dish) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    // Calculate values if not provided
    const calculatedSubtotal = subtotal || dish.cost * quantity;
    const calculatedGstPercentage = gst_percentage || 18;
    let calculatedFinalAmount = final_amount;

    if (!calculatedFinalAmount) {
      const gstAmount =
        (calculatedSubtotal - discount) * (calculatedGstPercentage / 100);
      calculatedFinalAmount = calculatedSubtotal - discount + gstAmount;
    }

    // Update the food billing record
    await existingBilling.update(
      {
        customer_id,
        dish_id,
        quantity,
        gst_percentage: calculatedGstPercentage,
        subtotal: calculatedSubtotal,
        discount: discount,
        final_amount: calculatedFinalAmount,
        hotel_id,
        reservation_id: reservation_id || null,
      },
      { transaction: t }
    );

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Food billing updated successfully",
      data: existingBilling,
    });
  } catch (error) {
    await t.rollback();
    console.error("Error updating food billing:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update food billing",
      error: error.message,
    });
  }
};
