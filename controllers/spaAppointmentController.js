import Customer from "../models/customer.js";
import Guest from "../models/guest.js";
import SpaService from "../models/SpaService.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaBilling from "../models/spaBilling.js";
import sequelize from "../config/database.js";
import { Op } from "sequelize";

export const createSpaAppointment = async (req, res) => {
  const loggedInUser = req.user.hotel_id;
  const createdBy = req.user.id;
  const updatedBy = req.user.id;
  const hotel_id = req.hotelId || req.user.hotel_id;

  try {
    const {
      mobile_number,
      name,
      guest_id,
      service_id,
      therapist_name,
      appointment_time,
      billing_type,
    } = req.body;
    const reservation_id = req.body.reservation_id || null;

    // Validate appointment time
    const appointmentDate = new Date(appointment_time);
    if (isNaN(appointmentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid appointment time format. Please provide a valid date and time",
      });
    }

    // Ensure appointment is not in the past
    if (appointmentDate < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Appointment time cannot be in the past",
      });
    }

    // Check if service exists
    const service = await SpaService.findByPk(service_id);
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    // Create or find customer if guest_id is provided
    let guest;
    if (!guest_id || guest_id === null) {
      guest = await Guest.create({
        first_name: name,
        last_name: " ",
        mobile_number: mobile_number,
        totalCost: 0,
        hotel_id: hotel_id,
        gender: " ",
      });
    }
    let customerId = null;

    // Check if a customer already exists for this guest
    let customer = await Customer.findOne({
      where: {
        guest_id: guest_id,
        hotel_id: hotel_id,
      },
    });

    if (!customer) {
      // If no customer exists, find the guest and create a customer
      guest = await Guest.findOne({
        where: {
          guest_id: guest_id,
          hotel_id: hotel_id,
        },
      });

      if (guest) {
        // Create a new customer based on the guest
        customer = await Customer.create({
          name: name || `${guest.first_name} ${guest.last_name}`,
          mobileNumber: mobile_number || guest.mobile_number,
          totalCost: 0,
          guest_id: guest.guest_id,
          hotel_id: hotel_id,
        });
        console.log("Created new customer from guest:", customer.id);
      }
    }

    if (customer) {
      customerId = customer.id;
    }

    // Create the appointment
    const appointment = await SpaAppointment.create({
      mobile_number,
      name,
      service_id,
      guest_id,
      customer_id: customerId,
      therapist_name,
      appointment_time: appointmentDate.toISOString(),
      hotel_id: hotel_id,
      reservation_id,
      created_by: createdBy,
      updated_by: updatedBy,
      billing_type: billing_type,
    });

    return res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      appointment,
      customer_id: customerId, // Include the customer ID in the response
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error creating appointment",
      error: error.message,
    });
  }
};

export const getAllSpaAppointments = async (req, res) => {
  const hotel_id = req.hotelId;
  try {
    const appointments = await SpaAppointment.findAll({
      where: { hotel_id: hotel_id },
      include: [
        {
          model: SpaService,
          attributes: ["service_name", "price", "duration", "gst"],
        },
        {
          model: Customer,
          attributes: ["id", "name", "mobileNumber"],
          required: false, // Make this association optional
        },
        {
          model: SpaBilling,
          as: "billing",
          attributes: [
            "id",
            "subtotal",
            "discount",
            "final_amount",
            "gst_percentage",
            "updatedAt",
          ],
          required: false, // Make this association optional
        },
      ],
      attributes: [
        "id",
        "mobile_number",
        "name",
        "service_id",
        "therapist_name",
        "appointment_time",
        "status",
        "guest_id",
      ],
      order: [["createdAt", "DESC"]],
    });

    // Calculate total price including GST for each appointment
    const appointmentsWithPrice = appointments.map((appointment) => {
      const appointmentData = appointment.toJSON();

      // If billing information exists, use it; otherwise calculate from service
      if (appointmentData.billing && appointmentData.billing.length > 0) {
        // Get the most recent billing record by sorting by updatedAt
        const billing = appointmentData.billing.sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        )[0];
        return {
          ...appointmentData,
          pricing: {
            basePrice: billing.subtotal,
            discount: billing.discount,
            gstPercentage: billing.gst_percentage,
            gstAmount:
              ((billing.subtotal - billing.discount) * billing.gst_percentage) /
              100,
            totalPrice: billing.final_amount,
          },
          billing: billing,
        };
      } else {
        // Fallback to service pricing if no billing exists
        const basePrice = parseFloat(appointmentData.SpaService.price);
        const gstPercentage = appointmentData.SpaService.gst;
        const gstAmount = (basePrice * gstPercentage) / 100;
        const totalPrice = basePrice + gstAmount;

        return {
          ...appointmentData,
          pricing: {
            basePrice: basePrice,
            discount: 0,
            gstPercentage: gstPercentage,
            gstAmount: gstAmount,
            totalPrice: totalPrice,
          },
        };
      }
    });

    return res.status(200).json({
      success: true,
      appointments: appointmentsWithPrice,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching appointments",
      error: error.message,
    });
  }
};

export const updateSpaAppointment = async (req, res) => {
  const loggedInUserId = req.user.id;

  try {
    const { id } = req.params;
    const {
      therapist_name,
      appointment_time,
      status,
      mobile_number,
      reservation_id,
      billing_type,
      // hotel_id,
    } = req.body;
    const hotel_id = req.hotelId;
    // Update the spa appointment
    const updatedAppointment = await SpaAppointment.update(
      {
        therapist_name,
        appointment_time,
        status,
        mobile_number,
        hotel_id,
        reservation_id: reservation_id || null,
        updated_by: loggedInUserId,
        billing_type: billing_type,
      },
      { where: { id }, returning: true }
    );

    if (!updatedAppointment[1].length) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment updated successfully",
      updatedAppointment: updatedAppointment[1][0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating appointment",
      error: error.message,
    });
  }
};

export const deleteSpaAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedCount = await SpaAppointment.destroy({ where: { id } });

    if (!deletedCount) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Appointment deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error deleting appointment",
      error: error.message,
    });
  }
};

export const exportSpaAppointmentsByDateRange = async (req, res) => {
  try {
    // Get hotel_id from query parameters, not req.hotelId
    const { hotel_id, start_date, end_date } = req.query;

    // Validate required parameters
    if (!hotel_id || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: "Hotel ID, start date and end date are required",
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
      `Fetching appointments for hotel ${hotel_id} from ${startDate} to ${endDate}`
    );

    // Fetch appointments within date range
    const appointments = await SpaAppointment.findAll({
      where: {
        hotel_id: parseInt(hotel_id), // Ensure it's an integer
        appointment_time: {
          [Op.between]: [startDate, endDate],
        },
      },
      include: [
        {
          model: SpaService,
          attributes: ["service_name", "price", "duration", "gst"],
        },
        {
          model: Customer,
          attributes: ["id", "name", "mobileNumber"],
          required: false,
        },
        {
          model: SpaBilling,
          as: "billing",
          attributes: [
            "id",
            "subtotal",
            "discount",
            "final_amount",
            "gst_percentage",
            "invoice_number",
            "updatedAt",
          ],
          required: false,
        },
      ],
      attributes: [
        "id",
        "mobile_number",
        "name",
        "service_id",
        "therapist_name",
        "appointment_time",
        "status",
        "guest_id",
        "customer_id",
        "billing_type",
      ],
      order: [["appointment_time", "ASC"]],
    });

    console.log(`Found ${appointments.length} appointments`);

    // Process appointments with billing information
    const appointmentsWithBilling = appointments.map((appointment) => {
      const appointmentData = appointment.toJSON();

      // Get the most recent billing record if exists
      let billing = null;
      if (appointmentData.billing && appointmentData.billing.length > 0) {
        billing = appointmentData.billing.sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        )[0];
      }

      // Calculate pricing information
      let pricing = {
        basePrice: 0,
        discount: 0,
        gstPercentage: 0,
        gstAmount: 0,
        totalPrice: 0,
      };

      if (billing) {
        // Use billing data
        pricing = {
          basePrice: billing.subtotal || 0,
          discount: billing.discount || 0,
          gstPercentage: billing.gst_percentage || 0,
          gstAmount:
            ((billing.subtotal - billing.discount) * billing.gst_percentage) /
            100,
          totalPrice: billing.final_amount || 0,
        };
      } else if (appointmentData.SpaService) {
        // Fallback to service pricing
        const basePrice = parseFloat(appointmentData.SpaService.price) || 0;
        const gstPercentage = parseFloat(appointmentData.SpaService.gst) || 0;
        const gstAmount = (basePrice * gstPercentage) / 100;
        const totalPrice = basePrice + gstAmount;

        pricing = {
          basePrice: basePrice,
          discount: 0,
          gstPercentage: gstPercentage,
          gstAmount: gstAmount,
          totalPrice: totalPrice,
        };
      }

      // If guest_id is null, it's an "out person" - use name from SpaAppointment
      // Otherwise, prefer Customer name if available, fallback to SpaAppointment name
      const customerName =
        appointmentData.guest_id === null
          ? appointmentData.name || "N/A"
          : appointmentData.Customer
          ? appointmentData.Customer.name
          : appointmentData.name || "N/A";

      const customerMobile =
        appointmentData.guest_id === null
          ? appointmentData.mobile_number || "N/A"
          : appointmentData.Customer
          ? appointmentData.Customer.mobileNumber
          : appointmentData.mobile_number || "N/A";

      return {
        appointmentId: appointmentData.id,
        customerName: customerName,
        customerMobile: customerMobile,
        customerId: appointmentData.customer_id,
        serviceName: appointmentData.SpaService?.service_name || "N/A",
        therapistName: appointmentData.therapist_name || "N/A",
        appointmentTime: appointmentData.appointment_time,
        status: appointmentData.status,
        billingType: appointmentData.billing_type,
        guestId: appointmentData.guest_id,
        // Pricing information
        basePrice: pricing.basePrice,
        discount: pricing.discount,
        gstPercentage: pricing.gstPercentage,
        gstAmount: pricing.gstAmount,
        totalPrice: pricing.totalPrice,
        // Billing information
        hasBilling: !!billing,
        invoiceNumber: billing ? billing.invoice_number : null,
        billingId: billing ? billing.id : null,
      };
    });

    // Calculate summary statistics
    const summary = {
      totalAppointments: appointmentsWithBilling.length,
      totalRevenue: appointmentsWithBilling.reduce(
        (sum, apt) => sum + (apt.totalPrice || 0),
        0
      ),
      totalDiscount: appointmentsWithBilling.reduce(
        (sum, apt) => sum + (apt.discount || 0),
        0
      ),
      totalGstAmount: appointmentsWithBilling.reduce(
        (sum, apt) => sum + (apt.gstAmount || 0),
        0
      ),
      appointmentsWithBilling: appointmentsWithBilling.filter(
        (apt) => apt.hasBilling
      ).length,
      appointmentsWithoutBilling: appointmentsWithBilling.filter(
        (apt) => !apt.hasBilling
      ).length,
    };

    return res.status(200).json({
      success: true,
      message: "Spa appointments exported successfully",
      dateRange: {
        startDate: start_date,
        endDate: end_date,
      },
      summary: summary,
      appointments: appointmentsWithBilling,
    });
  } catch (error) {
    console.error("Error exporting spa appointments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export spa appointments",
      error: error.message,
    });
  }
};
