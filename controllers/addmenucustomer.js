import Customer from "../models/customer.js";
import HotelMenu from "../models/hotelmenu.js";
import CustomerMenu from "../models/customermenuitem.js";
import Hotel from "../models/hotel.js";
import FoodBilling from "../models/foodBilling.js";
import fs from "fs";
import path from "path";
import { createCanvas } from "canvas";
import { fileURLToPath } from "url";
import sequelize from "../config/database.js";
import { Op } from "sequelize";

// Get the current directory path using import.meta.url
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const addMenuItemsForCustomer = async (req, res) => {
  const loggedInUser = req.user.hotel_id;

  const { id, menuItems, reservation_id, billing_type } = req.body;
  if (!Array.isArray(menuItems) || menuItems.length === 0) {
    return res.status(400).json({ message: "Menu items are required" });
  }

  try {
    const customer = await Customer.findByPk(id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const createdMenuItems = [];

    for (const item of menuItems) {
      const { menuId, quantity } = item;
      const menuItem = await HotelMenu.findByPk(menuId);
      if (!menuItem) {
        return res
          .status(404)
          .json({ message: `Menu item with id ${menuId} not found` });
      }

      const [customerMenu, created] = await CustomerMenu.findOrCreate({
        where: { customer_id: id, menuId },
        defaults: {
          quantity,
          hotel_id: loggedInUser,
          reservation_id: reservation_id || null,
          billing_type: billing_type || "direct",
        },
      });

      if (!created) {
        customerMenu.quantity += quantity;
        customerMenu.reservation_id = reservation_id || null;
        customerMenu.billing_type = billing_type || "direct";
        await customerMenu.save();
      }

      createdMenuItems.push(customerMenu);
    }

    return res.status(200).json({
      success: true,
      message: "Menu items successfully added to customer",
      data: createdMenuItems,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred",
      error: error.message,
    });
  }
};

export const getMenuDetailsByCustomerId = async (req, res) => {
  const { customer_id } = req.params;

  try {
    // Find all menu items for the given id
    const customerMenus = await CustomerMenu.findAll({
      where: {
        customer_id,
      },
      include: [
        {
          model: HotelMenu,
          attributes: ["dish", "type", "cost"], // Include type of dish and cost from HotelMenu
        },
      ],
      attributes: [
        "id",
        "menuId",
        "quantity",
        "reservation_id",
        "billing_type",
        "createdAt",
        "updatedAt",
      ], // Explicitly include reservation_id and billing_type
    });

    // If no menu items found for the customer
    if (!customerMenus || customerMenus.length === 0) {
      return res
        .status(404)
        .json({ message: "No menu items found for this customer" });
    }

    // Calculate the total cost for the customer
    let totalCost = 0;
    const responseData = customerMenus.map((customerMenu) => {
      const finalAmount = customerMenu.quantity * customerMenu.HotelMenu.cost;
      totalCost += finalAmount; // Adding the final amount to the total cost

      return {
        id: customerMenu.id,
        menuId: customerMenu.menuId,
        type: customerMenu.HotelMenu.type, // Type of the dish
        dish: customerMenu.HotelMenu.dish, // Name of the dish
        cost: customerMenu.HotelMenu.cost, // Cost of the menu item
        quantity: customerMenu.quantity, // Quantity of the item
        finalAmount: finalAmount, // Final amount (quantity * cost)
        reservation_id: customerMenu.reservation_id, // Reservation ID for billing context
        billing_type: customerMenu.billing_type, // Billing type (direct or room)
        createdAt: customerMenu.createdAt,
        updatedAt: customerMenu.updatedAt,
      };
    });

    // Update the total cost for the customer in the database
    await Customer.update(
      { totalCost }, // Setting the updated total cost
      { where: { id: customer_id } } // Identifying the customer by id
    );

    return res.status(200).json({
      success: true,
      message: "Menu details fetched and total cost updated successfully",
      data: responseData,
      totalCost: totalCost, // Returning the updated total cost
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred",
      error: error.message,
    });
  }
};

export const updateMenuItemsForCustomer = async (req, res) => {
  const { customer_id } = req.params;
  const { menuItems, reservation_id, billing_type } = req.body;

  if (!Array.isArray(menuItems) || menuItems.length === 0) {
    return res.status(400).json({ message: "Menu items are required." });
  }

  try {
    // Use customer_id instead of id
    const customer = await Customer.findByPk(customer_id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    const updatedMenuItems = [];

    for (const item of menuItems) {
      const { menuId, quantity } = item;

      const menuItem = await HotelMenu.findByPk(menuId);
      if (!menuItem) {
        return res.status(404).json({
          message: `Menu item with id ${menuId} not found.`,
          success: false,
        });
      }

      const customerMenu = await CustomerMenu.findOne({
        where: { customer_id, menuId },
      });

      if (!customerMenu) {
        return res.status(404).json({
          message: `Menu item with id ${menuId} not linked to customer ${customer_id}.`,
          success: false,
        });
      }

      customerMenu.quantity = quantity;
      customerMenu.reservation_id = reservation_id || null;
      customerMenu.billing_type = billing_type || "direct";
      await customerMenu.save();

      updatedMenuItems.push(customerMenu);
    }

    return res.status(200).json({
      success: true,
      message: "Menu items successfully updated for customer.",
      data: updatedMenuItems,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred.",
      error: error.message,
    });
  }
};

export const deleteMenuItemsForCustomer = async (req, res) => {
  const { customer_id } = req.params; // Get id from params

  try {
    // Check if the customer exists
    const customer = await Customer.findByPk(id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    // Find all menu items for this customer
    const customerMenuItems = await CustomerMenu.findAll({
      where: { id },
    });

    if (customerMenuItems.length === 0) {
      return res.status(404).json({
        message: `No menu items linked to customer ${id}`,
        success: false,
      });
    }

    // Delete all the menu items for this customer
    await CustomerMenu.destroy({
      where: { customer_id },
    });

    return res.status(200).json({
      success: true,
      message: `All menu items successfully removed for customer ${id}.`,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred.",
      error: error.message,
    });
  }
};

export const deleteMenuItems = async (req, res) => {
  const { customer_id, menuId } = req.params; // Get id and menuId from params

  try {
    // Check if the customer exists
    const customer = await Customer.findByPk(customer_id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    // Check if the menu item exists for the customer
    const customerMenuItem = await CustomerMenu.findOne({
      where: { customer_id, menuId },
    });

    if (!customerMenuItem) {
      return res.status(404).json({
        message: `Menu item with id ${menuId} not found for customer ${customer_id}`,
        success: false,
      });
    }

    // Delete the specific menu item for the customer
    await customerMenuItem.destroy();

    return res.status(200).json({
      success: true,
      message: `Menu item with id ${menuId} successfully removed for customer ${customer_id}.`,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred.",
      error: error.message,
    });
  }
};

export const getMenuDetailsInImage = async (req, res) => {
  const { customer_id } = req.params;

  try {
    const customer = await Customer.findOne({
      where: { id: customer_id },
      attributes: ["name", "mobileNumber", "hotel_id"],
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const hotel = await Hotel.findOne({
      where: { hotel_id: customer.hotel_id },
      attributes: ["hotel_name"],
    });

    const customerMenus = await CustomerMenu.findAll({
      where: { customer_id },
      include: [
        {
          model: HotelMenu,
          attributes: ["dish", "type", "cost"],
        },
      ],
    });


    // const latestBillings = await sequelize.query(`
    //   SELECT DISTINCT ON (dish_id) 
    //     dish_id, subtotal, discount, final_amount, gst_percentage, billing_status
    //   FROM food_billings 
    //   WHERE customer_id = ${customer_id}
    //   ORDER BY dish_id, "createdAt" DESC
    // `);

    // Get food billing data for this customer to include discount and billing status information
    // Get the latest billing record for each dish using a subquery
    const latestBillings = await sequelize.query(
      `
      SELECT DISTINCT ON (dish_id) 
        dish_id, subtotal, discount, final_amount, gst_percentage, billing_status
      FROM food_billings 
      WHERE customer_id = :customerId
      ORDER BY dish_id, "createdAt" DESC
    `,
      {
        replacements: { customerId: customer_id },
      }
    );

    const foodBillings = latestBillings[0];

    if (!customerMenus?.length) {
      return res.status(404).json({
        success: false,
        message: "No menu items found for this customer",
      });
    }

    let totalCost = 0;
    let totalDiscount = 0;
    const menuItems = customerMenus.map((item) => {
      const finalAmount = item.quantity * item.HotelMenu.cost;
      totalCost += finalAmount;

      // Find corresponding food billing for this dish to get discount
      // Get the latest billing record for this specific dish
      const billing = foodBillings.find((b) => b.dish_id === item.menuId);
      const discount = billing ? billing.discount : 0;
      totalDiscount += discount;

      return {
        menuId: item.menuId,
        type: item.HotelMenu.type,
        dish: item.HotelMenu.dish,
        cost: item.HotelMenu.cost,
        quantity: item.quantity,
        finalAmount,
        discount: discount,
        billingData: billing
          ? {
              subtotal: billing.subtotal,
              discount: billing.discount,
              final_amount: billing.final_amount,
              gst_percentage: billing.gst_percentage,
              billing_status: billing.billing_status,
            }
          : null,
      };
    });

    await Customer.update({ totalCost }, { where: { id: customer_id } });

    // Calculate billing status summary
    const billingStatusSummary = {
      PENDING: 0,
      PAID: 0,
      PARTIALLY_PAID: 0,
      CANCELLED: 0,
    };

    foodBillings.forEach((billing) => {
      if (
        billing.billing_status &&
        billingStatusSummary.hasOwnProperty(billing.billing_status)
      ) {
        billingStatusSummary[billing.billing_status]++;
      }
    });

    return res.json({
      success: true,
      customer_id,
      customerName: customer.name,
      mobileNumber: customer.mobileNumber,
      hotelName: hotel.hotel_name,
      menuItems,
      totalCost,
      totalDiscount,
      hasBillingData: foodBillings.length > 0,
      billingStatusSummary,
    });
  } catch (error) {
    console.error("Menu Details Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch menu details",
      error: error.message,
    });
  }
};
