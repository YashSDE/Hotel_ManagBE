import RoomHistory from "../models/RoomHistory.js";
import Room from "../models/room.js";
import User from "../models/user.js";
import { Reservation } from "../models/reservation.js";
import Guest from "../models/guest.js";
import Hotel from "../models/hotel.js";
import CustomerMenu from "../models/customermenuitem.js";
import Customer from "../models/customer.js";
import HotelMenu from "../models/hotelmenu.js";
import { Op } from "sequelize";

// Get all room history entries with pagination
export const getAllRoomHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const history = await RoomHistory.findAndCountAll({
      include: [
        {
          model: Room,
          as: "room_details",
          attributes: ["room_number", "room_type", "hotel_id"],
          include: [
            {
              model: Hotel,
              as: "hotel",
              attributes: ["hotel_name", "hotel_id"],
            },
          ],
        },
        {
          model: User,
          attributes: ["name", "role"],
          as: "changed_by_user",
        },
        {
          model: Reservation,
          required: false,
          as: "reservation_details",
          attributes: [
            "reservation_id",
            "guest_id",
            "guest_name",
            "check_in_date",
            "check_out_date",
            "status",
            "room_type",
            "ac_no_ac",
            "tariff_charges",
            "guest_type",
          ],
          include: [
            {
              model: Guest,
              required: false,
              as: "guest",
              attributes: [
                "guest_id",
                "first_name",
                "last_name",
                "mobile_number",
                "email",
                "gender",
                "age",
                "nationality",
              ],
            },
            {
              model: Hotel,
              as: "hotel",
              attributes: ["hotel_name", "hotel_id"],
            },
          ],
        },
      ],
      order: [["changeTimestamp", "DESC"]],
      offset,
      limit,
    });

    // Transform the response to include guest information more clearly
    const transformedHistory = history.rows.map((record) => {
      const plainRecord = record.get({ plain: true });
      const reservationDetails = plainRecord.reservation_details;
      const guestDetails = reservationDetails?.guest;

      const baseRecord = {
        history_id: plainRecord.history_id,
        room_info: {
          room_id: plainRecord.room_id,
          room_number: plainRecord.room_details?.room_number,
          room_type: plainRecord.room_details?.room_type,
          current_status: plainRecord.roomstatus,
          ac_no_ac: plainRecord.ac_no_ac,
          tariff: plainRecord.tariff,
        },
        hotel_info: {
          hotel_id: plainRecord.room_details?.hotel?.hotel_id,
          hotel_name: plainRecord.room_details?.hotel?.hotel_name,
        },
        changed_by: {
          name: plainRecord.changed_by_user?.name,
          role: plainRecord.changed_by_user?.role,
          user_id: plainRecord.changedBy,
        },
        change_info: {
          timestamp: plainRecord.changeTimestamp,
          change_type: reservationDetails
            ? "RESERVATION_RELATED"
            : "DIRECT_UPDATE",
          previous_status: null, // You might want to add this to your model
          new_status: plainRecord.roomstatus,
        },
      };

      // Only add reservation and guest info if this change was related to a reservation
      if (reservationDetails) {
        baseRecord.reservation_info = {
          reservation_id: reservationDetails.reservation_id,
          check_in_date: reservationDetails.check_in_date,
          check_out_date: reservationDetails.check_out_date,
          status: reservationDetails.status,
          room_type: reservationDetails.room_type,
          ac_no_ac: reservationDetails.ac_no_ac,
          tariff_charges: reservationDetails.tariff_charges,
          guest_type: reservationDetails.guest_type,
        };

        if (guestDetails) {
          baseRecord.guest_info = {
            guest_id: guestDetails.guest_id,
            guest_name: reservationDetails.guest_name,
            first_name: guestDetails.first_name,
            last_name: guestDetails.last_name,
            mobile_number: guestDetails.mobile_number,
            email: guestDetails.email,
            gender: guestDetails.gender,
            age: guestDetails.age,
            nationality: guestDetails.nationality,
          };
        }
      } else {
        baseRecord.change_description = `Direct room status update to ${plainRecord.roomstatus} by ${plainRecord.changed_by_user?.name}`;
      }

      return baseRecord;
    });

    return res.status(200).json({
      success: true,
      data: {
        history: transformedHistory,
        totalEntries: history.count,
        totalPages: Math.ceil(history.count / pageSize),
        currentPage: parseInt(page),
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching room history",
      error: error.message,
    });
  }
};

// Get history for a specific room
export const getRoomHistory = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    // console.log(`Fetching room history for roomId: ${roomId}`);

    // Fetch room history with reservations and guests
    const history = await RoomHistory.findAndCountAll({
      where: { 
        room_id: roomId,
      },
      include: [
        {
          model: Room,
          as: "room_details",
          attributes: ["room_number", "room_type"],
          include: [
            {
              model: Hotel,
              as: "hotel",
              attributes: ["hotel_name"],
            },
          ],
        },
        {
          model: User,
          attributes: ["name", "role"],
          as: "changed_by_user",
        },
        {
          model: Reservation,
          required: false,
          as: "reservation_details",
          attributes: [
            "guest_id",
            "check_in_date",
            "check_out_date",
            "status",
            "guest_name",
          ],
          include: [
            {
              model: Guest,
              required: false,
              as: "guest",
              attributes: ["first_name", "last_name", "mobile_number", "email"],
            },
          ],
        },
      ],
      order: [["changeTimestamp", "DESC"]],
      offset,
      limit,
    });

    // console.log("Fetched room history:", history.rows);

    // Transform the response and manually fetch customer menu
    const transformedHistory = await Promise.all(
      history.rows.map(async (record) => {
        const plainRecord = record.get({ plain: true });
        // console.log("Processing record:", plainRecord);

        // Get guest_id from reservation
        const guestId = plainRecord.reservation_details?.guest_id;
        // console.log("Guest ID:", guestId);

        let orderedMenuItems = [];

        if (guestId) {
          // console.log(`Fetching customer for guest_id: ${guestId}`);
          const customer = await Customer.findOne({
            where: { guest_id: guestId },
            attributes: ["id"],
            raw: true,
          });

          // console.log("Fetched Customer:", customer);

          if (customer) {
            const customerId = customer.id;
            // console.log(`Fetching ordered menu for customer_id: ${customerId}`);

            orderedMenuItems = await CustomerMenu.findAll({
              where: { customer_id: customerId },
              attributes: ["menuId", "quantity"],
              raw: true,
            });

            // console.log("Ordered menu items:", orderedMenuItems);

            // Fetch menu details
            const menuIds = orderedMenuItems.map((item) => item.menuId);
            if (menuIds.length) {
              // console.log(`Fetching menu details for menuIds: ${menuIds}`);
              const menuItems = await HotelMenu.findAll({
                where: { id: menuIds },
                attributes: ["id", "dish", "type", "cost"],
                raw: true,
              });

              // console.log("Fetched menu details:", menuItems);

              // Map menu details to orders
              orderedMenuItems = orderedMenuItems.map((order) => ({
                ...order,
                menu: menuItems.find((menu) => menu.id === order.menuId),
              }));
            }
          }
        }

        return {
          ...plainRecord,
          guest_info: plainRecord.reservation_details
            ? {
                guest_name: plainRecord.reservation_details.guest_name,
                ...plainRecord.reservation_details.guest,
              }
            : null,
          hotel_name: plainRecord.room_details?.hotel?.hotel_name,
          changed_by: {
            name: plainRecord.changed_by_user?.name,
            role: plainRecord.changed_by_user?.role,
          },
          ordered_menu: orderedMenuItems, // Attach manually fetched menu orders
        };
      })
    );

    // console.log("Final transformed history:", transformedHistory);

    return res.status(200).json({
      success: true,
      data: {
        history: transformedHistory,
        totalEntries: history.count,
        totalPages: Math.ceil(history.count / pageSize),
        currentPage: parseInt(page),
      },
    });
  } catch (error) {
    console.error("Error fetching room history:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching room history",
      error: error.message,
    });
  }
};

// Get history entries between two dates
export const getRoomHistoryByDateRange = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const limit = parseInt(pageSize);

    const history = await RoomHistory.findAndCountAll({
      where: {
        changeTimestamp: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      },
      include: [
        {
          model: Room,
          as: "room_details",
          attributes: ["room_number", "room_type"],
          include: [
            {
              model: Hotel,
              as: "hotel",
              attributes: ["hotel_name"],
            },
          ],
        },
        {
          model: User,
          attributes: ["name", "role"],
          as: "changed_by_user",
        },
        {
          model: Reservation,
          required: false,
          as: "reservation_details",
          attributes: [
            "guest_id",
            "check_in_date",
            "check_out_date",
            "status",
            "guest_name",
          ],
          include: [
            {
              model: Guest,
              required: false,
              as: "guest",
              attributes: ["first_name", "last_name", "mobile_number", "email"],
            },
          ],
        },
      ],
      order: [["changeTimestamp", "DESC"]],
      offset,
      limit,
    });

    // Transform the response to include guest information more clearly
    const transformedHistory = history.rows.map((record) => {
      const plainRecord = record.get({ plain: true });
      return {
        ...plainRecord,
        guest_info: plainRecord.reservation_details
          ? {
              guest_name: plainRecord.reservation_details.guest_name,
              ...plainRecord.reservation_details.guest,
            }
          : null,
        hotel_name: plainRecord.room_details?.hotel?.hotel_name,
        changed_by: {
          name: plainRecord.changed_by_user?.name,
          role: plainRecord.changed_by_user?.role,
        },
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        history: transformedHistory,
        totalEntries: history.count,
        totalPages: Math.ceil(history.count / pageSize),
        currentPage: parseInt(page),
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching room history",
      error: error.message,
    });
  }
};
