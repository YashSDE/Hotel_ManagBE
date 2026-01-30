import Customer from "../models/customer.js";
import CustomerMenu from "../models/customermenuitem.js";
import Guest from "../models/guest.js";
import Hotel from "../models/hotel.js";
import HotelMenu from "../models/hotelmenu.js";
import Reservation from "../models/reservation.js";
import Room from "../models/room.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaService from "../models/SpaService.js";
import User from "../models/user.js";
import {
  calculateRoomCharges,
  calculateSpaCharges,
  calculateRestaurantCharges,
  formatGuestDetails,
  formatRoomDetails,
  formatSpaDetails,
  formatRestaurantDetails,
} from "../utils/invoice.utils.js";

export const getInvoiceData = async (req, res) => {
  const TAX_RATES = {
    SPA: 0.18,
    RESTAURANT: 0.05,
  };

  try {
    const { id } = req.params;
    const guestId = parseInt(id);

    if (isNaN(guestId)) {
      return res.status(400).json({
        success: false,
        message: "Guest ID must be a valid number",
      });
    }

    const guest = await Guest.findByPk(guestId, {
      attributes: [
        "first_name",
        "last_name",
        "mobile_number",
        "email",
        "arrive_from",
        "departure_to",
        "nationality",
        "gender",
        "age",
        "vehicle_number",
        "date_of_birth",
        "address",
        "hotel_id",
      ],
      include: [
        {
          model: Reservation,
          as: "guest_reservations",
          required: false,
          limit: 1,
          order: [["check_in_date", "DESC"]],
          include: [
            {
              model: Room,
              as: "room",
              attributes: ["room_number", "room_type", "tariff", "ac_no_ac"],
            },
          ],
        },
        {
          model: SpaAppointment,
          as: "spa_appointments",
          limit: 1,
          order: [["appointment_time", "DESC"]],
          include: [
            {
              model: SpaService,
              attributes: ["service_name", "duration", "price"],
            },
          ],
        },
        {
          model: Customer,
          as: "customers",
          required: false,
          order: [["id", "DESC"]],
          include: [
            {
              model: CustomerMenu,
              include: [
                {
                  model: HotelMenu,
                  attributes: ["dish", "type", "cost"],
                },
              ],
            },
          ],
        },
      ],
      nest: true,
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    const hotel = await Hotel.findByPk(guest.hotel_id, {
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["name", "email", "mobile"],
        },
      ],
    });

    const latestReservation = guest.guest_reservations[0];
    const latestSpa = guest.spa_appointments[0];
    const latestCustomer = guest.customers[0];

    // Calculate charges
    const roomCharges = calculateRoomCharges(latestReservation);
    const spaCharges = calculateSpaCharges(latestSpa);
    const restaurantCharges = calculateRestaurantCharges(latestCustomer);

    // Calculate GST
    const spaGST = spaCharges * TAX_RATES.SPA;
    const restaurantGST = restaurantCharges * TAX_RATES.RESTAURANT;
    const roomGST = roomCharges * (hotel.gst_percentage / 100 || 0.18);
    const totalGST = spaGST + restaurantGST + roomGST;
    const totalAmount = roomCharges + spaCharges + restaurantCharges + totalGST;

    const guestData = {
      guest_details: formatGuestDetails(guest),
      billing: {
        summary: {
          room_charges: roomCharges,
          spa_charges: spaCharges,
          restaurant_charges: restaurantCharges,
          spa_gst: spaGST,
          restaurant_gst: restaurantGST,
          room_gst: roomGST,
          total_gst: totalGST,
          total_amount: totalAmount,
        },
        latest_details: {
          room: formatRoomDetails(latestReservation),
          spa: formatSpaDetails(latestSpa),
          restaurant: formatRestaurantDetails(latestCustomer),
        },
      },
      hotel_details: {
        hotel_name: hotel.hotel_name,
        hotel_gst_number: hotel.gst_number,
        hotel_gst: hotel.gst_percentage,
        hotel_number: hotel.owner.mobile,
        hotel_email: hotel.owner.email,
        hotel_owner: hotel.owner.name,
        hotel_address: hotel.address,
      },
    };

    return res.status(200).json({
      success: true,
      data: guestData,
    });
  } catch (error) {
    console.error("Invoice Generation Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate invoice",
      error: error.message,
    });
  }
};
