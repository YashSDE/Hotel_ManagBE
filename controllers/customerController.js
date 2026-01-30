import Customer from "../models/customer.js";
import Guest from "../models/guest.js";
import sequelize from "../config/database.js";

export const addCustomer = async (req, res) => {
  const loggedInUser = req.user.hotel_id;
  try {
    const { name, mobileNumber } = req.body;

    if (!name || !mobileNumber) {
      return res
        .status(400)
        .json({ message: "Name and mobile number are required." });
    }

    const guest = await Guest.findOne({
      where: { mobile_number: mobileNumber },
    });

    const guest_id = guest ? guest.guest_id : null;

    const customer = await Customer.create({
      name,
      mobileNumber,
      totalCost: 0,
      hotel_id: req.hotelId,
      guest_id,
    });

    return res.status(201).json({
      success: true,
      message: "Customer added successfully.",
      customer,
    });
  } catch (error) {
    console.error("Error adding customer:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while adding the customer.",
      error,
    });
  }
};

export const getAllCustomers = async (req, res) => {
  // const { hotel_id } = req.body;
  // const loggedInUser = req.user.hotel_id;
  const hotel_id = req.hotelId;
  try {
    // Extract pagination parameters from query string
    const { page = 1, limit = 10 } = req.query;

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    // Fetch customers with pagination (without including Guest details)
    const { count, rows: customers } = await Customer.findAndCountAll({
      where: { hotel_id: hotel_id },
      offset: parseInt(offset), // Ensure it's an integer
      limit: parseInt(limit), // Ensure it's an integer
      order: [["createdAt", "DESC"]],
    });

    // Fetch billing data for each customer using the billing logic from getMenuDetailsInImage
    const customersWithBillingStatus = await Promise.all(
      customers.map(async (customer) => {
        // Get food billing data for this customer to include discount and billing status information
        // Get the latest billing record for each dish using a subquery
        const latestBillings = await sequelize.query(
          `
          SELECT DISTINCT ON (dish_id) 
            dish_id, subtotal, discount, final_amount, gst_percentage, billing_status
          FROM food_billings 
          WHERE customer_id = :customerId AND hotel_id = :hotelId
          ORDER BY dish_id, "createdAt" DESC
        `,
          {
            replacements: { customerId: customer.id, hotelId: hotel_id },
            type: sequelize.QueryTypes.SELECT,
          }
        );

        const foodBillings = latestBillings;

        // Calculate aggregated billing amounts
        let totalSubtotal = 0;
        let totalDiscount = 0;
        let totalGstAmount = 0;
        let totalFinalAmount = 0;

        foodBillings.forEach((billing) => {
          const subtotal = parseFloat(billing.subtotal) || 0;
          const discount = parseFloat(billing.discount) || 0;
          const gstPercentage = parseFloat(billing.gst_percentage) || 0;
          const finalAmount = parseFloat(billing.final_amount) || 0;

          totalSubtotal += subtotal;
          totalDiscount += discount;
          totalFinalAmount += finalAmount;

          // Calculate GST amount: (subtotal - discount) * (gst_percentage / 100)
          const amountAfterDiscount = subtotal - discount;
          const gstAmount = amountAfterDiscount * (gstPercentage / 100);
          totalGstAmount += gstAmount;
        });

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

        // Get the overall billing status (if all are PAID, return PAID, etc.)
        let overallBillingStatus = null;
        if (foodBillings.length > 0) {
          const uniqueStatuses = [
            ...new Set(foodBillings.map((b) => b.billing_status)),
          ];
          if (uniqueStatuses.length === 1) {
            overallBillingStatus = uniqueStatuses[0];
          } else if (uniqueStatuses.some((s) => s === "PAID")) {
            overallBillingStatus = "PARTIALLY_PAID";
          } else {
            overallBillingStatus = uniqueStatuses[0] || "PENDING";
          }
        }

        return {
          ...customer.toJSON(),
          billing_status: overallBillingStatus,
          hasBillingData: foodBillings.length > 0,
          billingStatusSummary,
          billingAmounts: {
            totalSubtotal: parseFloat(totalSubtotal.toFixed(2)),
            totalDiscount: parseFloat(totalDiscount.toFixed(2)),
            totalGstAmount: parseFloat(totalGstAmount.toFixed(2)),
            totalFinalAmount: parseFloat(totalFinalAmount.toFixed(2)),
          },
        };
      })
    );

    // Return paginated response
    res.status(200).json({
      success: true,
      message: "Customers retrieved successfully.",
      data: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        customers: customersWithBillingStatus,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "An error occurred while retrieving customers.",
      error,
    });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: "Customer ID is required." });
    }

    // Find and delete the customer
    const deletedCustomer = await Customer.destroy({
      where: { id },
    });

    if (!deletedCustomer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while deleting the customer.",
      error,
    });
  }
};
