import { Op } from "sequelize";
import Room from "../models/room.js";
import RoomHistory from "../models/RoomHistory.js";
import CustomerMenu from "../models/customermenuitem.js";
import HotelMenu from "../models/hotelmenu.js";
import SpaAppointment from "../models/SpaAppointment.js";
import SpaService from "../models/SpaService.js";
import SpaBilling from "../models/spaBilling.js";
import sequelize from "../config/database.js";

export const getHotelInsights = async (req, res) => {
  try {
    const {
      hotel_id,
      startDate,
      endDate,
      roomType,
      acType,
      priceRangeMin,
      priceRangeMax,
      menuCategory,
      spaService,
    } = req.body;

    if (!hotel_id) {
      return res.status(400).json({
        success: false,
        message: "Hotel ID is required",
      });
    }

    // Build room filters
    let roomWhereCondition = { hotel_id: hotel_id };
    let roomHistoryWhereCondition = {};

    if (roomType) {
      roomWhereCondition.room_type = roomType;
    }
    if (acType) {
      roomWhereCondition.ac_no_ac = acType;
    }
    if (priceRangeMin || priceRangeMax) {
      roomWhereCondition.tariff = {};
      if (priceRangeMin) roomWhereCondition.tariff[Op.gte] = priceRangeMin;
      if (priceRangeMax) roomWhereCondition.tariff[Op.lte] = priceRangeMax;
    }
    if (startDate || endDate) {
      roomHistoryWhereCondition.createdAt = {};
      if (startDate)
        roomHistoryWhereCondition.createdAt[Op.gte] = new Date(startDate);
      if (endDate)
        roomHistoryWhereCondition.createdAt[Op.lte] = new Date(endDate);
    }

    // Get top most booked rooms with filters
    const topRooms = await RoomHistory.findAll({
      attributes: [
        [sequelize.col("RoomHistory.room_id"), "room_id"],
        [sequelize.col("RoomHistory.room_number"), "room_number"],
        [
          sequelize.fn("COUNT", sequelize.col("RoomHistory.room_id")),
          "booking_count",
        ],
      ],
      where: roomHistoryWhereCondition,
      include: [
        {
          model: Room,
          required: true,
          where: roomWhereCondition,
          attributes: ["room_type", "ac_no_ac", "tariff"],
        },
      ],
      group: [
        "RoomHistory.room_id",
        "RoomHistory.room_number",
        "Room.room_id",
        "Room.room_type",
        "Room.ac_no_ac",
        "Room.tariff",
      ],
      order: [
        [sequelize.fn("COUNT", sequelize.col("RoomHistory.room_id")), "DESC"],
      ],
    });

    // Build menu items query with filters
    let menuWhereClause = "hm.hotel_id = :hotel_id";
    let menuReplacements = { hotel_id };

    if (menuCategory) {
      menuWhereClause += " AND hm.type = :menuCategory";
      menuReplacements.menuCategory = menuCategory;
    }
    if (priceRangeMin) {
      menuWhereClause += " AND hm.cost >= :priceRangeMin";
      menuReplacements.priceRangeMin = priceRangeMin;
    }
    if (priceRangeMax) {
      menuWhereClause += " AND hm.cost <= :priceRangeMax";
      menuReplacements.priceRangeMax = priceRangeMax;
    }
    if (startDate || endDate) {
      if (startDate) {
        menuWhereClause += ' AND cm."createdAt" >= :startDate';
        menuReplacements.startDate = startDate;
      }
      if (endDate) {
        menuWhereClause += ' AND cm."createdAt" <= :endDate';
        menuReplacements.endDate = endDate;
      }
    }

    // Get top ordered menu items with filters - only include items with orders
    const topMenuItems = await sequelize.query(
      `
            SELECT 
                hm.id,
                hm.dish,
                hm.type,
                hm.cost,
                COUNT(cm.id) as order_count,
                COALESCE(SUM(cm.quantity), 0) as total_quantity
            FROM "hotel_menu" hm
            INNER JOIN "customermenu" cm ON cm."menuId" = hm.id
            WHERE ${menuWhereClause}
            GROUP BY hm.id, hm.dish, hm.type, hm.cost
            HAVING COUNT(cm.id) > 0
            ORDER BY COUNT(cm.id) DESC, SUM(COALESCE(cm.quantity, 0)) DESC
             
        `,
      {
        replacements: menuReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Build spa services query with filters
    let spaWhereClause = "ss.hotel_id = :hotel_id";
    let spaReplacements = { hotel_id };
    let spaAppointmentFilter = "";

    if (spaService) {
      spaWhereClause += " AND ss.service_name = :spaService";
      spaReplacements.spaService = spaService;
    }
    if (priceRangeMin) {
      spaWhereClause += " AND ss.price >= :priceRangeMin";
      spaReplacements.priceRangeMin = priceRangeMin;
    }
    if (priceRangeMax) {
      spaWhereClause += " AND ss.price <= :priceRangeMax";
      spaReplacements.priceRangeMax = priceRangeMax;
    }
    if (startDate || endDate) {
      if (startDate) {
        spaAppointmentFilter += " AND sa.appointment_time >= :startDate";
        spaReplacements.startDate = startDate;
      }
      if (endDate) {
        spaAppointmentFilter += " AND sa.appointment_time <= :endDate";
        spaReplacements.endDate = endDate;
      }
    }

    // Get top spa services with filters - only include services with appointments
    const topSpaServices = await sequelize.query(
      `
            SELECT 
                ss.id,
                ss.service_name,
                ss.duration,
                ss.price,
                COUNT(sa.id) as appointment_count
            FROM "SpaServices" ss
            INNER JOIN "SpaAppointments" sa ON sa.service_id = ss.id
            WHERE ${spaWhereClause}
            AND sa.hotel_id = :hotel_id
            ${spaAppointmentFilter}
            GROUP BY ss.id, ss.service_name, ss.duration, ss.price
            HAVING COUNT(sa.id) > 0
            ORDER BY appointment_count DESC, ss.service_name ASC
         
        `,
      {
        replacements: spaReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // console.log('Spa Services Results:', JSON.stringify(topSpaServices, null, 2));

    // Build spa appointments filters
    let spaAppointmentWhereCondition = { hotel_id: hotel_id };
    let spaServiceWhereCondition = {};

    if (startDate || endDate) {
      spaAppointmentWhereCondition.appointment_time = {};
      if (startDate)
        spaAppointmentWhereCondition.appointment_time[Op.gte] = new Date(
          startDate
        );
      if (endDate)
        spaAppointmentWhereCondition.appointment_time[Op.lte] = new Date(
          endDate
        );
    }
    if (spaService) {
      spaServiceWhereCondition.service_name = spaService;
    }
    if (priceRangeMin || priceRangeMax) {
      spaServiceWhereCondition.price = {};
      if (priceRangeMin) spaServiceWhereCondition.price[Op.gte] = priceRangeMin;
      if (priceRangeMax) spaServiceWhereCondition.price[Op.lte] = priceRangeMax;
    }

    // Get spa appointments for the hotel with filters
    const spaAppointments = await SpaAppointment.findAll({
      where: spaAppointmentWhereCondition,
      include: [
        {
          model: SpaService,
          where:
            Object.keys(spaServiceWhereCondition).length > 0
              ? spaServiceWhereCondition
              : undefined,
          attributes: ["id", "service_name", "price", "duration"],
          required: Object.keys(spaServiceWhereCondition).length > 0,
        },
      ],
    });

    // Get tax insights data
    const taxInsights = await getTaxInsights(hotel_id, startDate, endDate);

    // Fetch spa billing data for each appointment with GST information
    const spaAppointmentsWithBilling = await Promise.all(
      spaAppointments.map(async (appointment) => {
        const appointmentData = {
          id: appointment.id,
          mobile_number: appointment.mobile_number,
          name: appointment.name,
          appointment_time: appointment.appointment_time,
          service_id: appointment.service_id,
          therapist_name: appointment.therapist_name,
          status: appointment.status,
          services: appointment.SpaService
            ? [
                {
                  service_name: appointment.SpaService.service_name,
                  price: appointment.SpaService.price,
                  duration: appointment.SpaService.duration,
                },
              ]
            : [],
          billing: null,
        };

        // Fetch spa billing for this appointment
        try {
          const spaBilling = await SpaBilling.findOne({
            where: { appointment_id: appointment.id },
          });

          if (spaBilling) {
            appointmentData.billing = {
              gst_percentage: parseFloat(spaBilling.gst_percentage) || 0,
              subtotal: parseFloat(spaBilling.subtotal) || 0,
              discount: parseFloat(spaBilling.discount) || 0,
              final_amount: parseFloat(spaBilling.final_amount) || 0,
              invoice_number: spaBilling.invoice_number,
              time: spaBilling.time,
            };
          }
        } catch (error) {
          console.error(
            `Error fetching spa billing for appointment ${appointment.id}:`,
            error
          );
        }

        return appointmentData;
      })
    );

    // console.log('Retrieved Spa Appointments:', JSON.stringify(spaAppointments, null, 2)); // Debugging log

    return res.status(200).json({
      success: true,
      data: {
        topRooms: topRooms.map((room) => ({
          room_number: room.room_number,
          room_type: room.Room.room_type,
          ac_no_ac: room.Room.ac_no_ac,
          tariff: room.Room.tariff,
          booking_count: parseInt(room.dataValues.booking_count),
        })),
        topMenuItems: topMenuItems.map((item) => ({
          name: item.dish,
          category: item.type,
          price: item.cost,
          order_count: parseInt(item.order_count || 0),
          total_quantity: parseInt(item.total_quantity || 0),
        })),
        topSpaServices: topSpaServices.map((service) => ({
          name: service.service_name,
          duration: service.duration,
          price: service.price,
          appointment_count: parseInt(service.appointment_count || 0),
        })),
        spa_appointments: spaAppointmentsWithBilling,
        taxInsights: taxInsights,
      },
    });
  } catch (error) {
    console.error("Error in getHotelInsights:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Helper function to get tax insights data
const getTaxInsights = async (hotel_id, startDate, endDate) => {
  try {
    // Build date filter for tax queries
    let dateFilter = "";
    let dateReplacements = { hotel_id };

    if (startDate || endDate) {
      if (startDate) {
        dateFilter += ' AND b."createdAt" >= :startDate';
        dateReplacements.startDate = startDate;
      }
      if (endDate) {
        dateFilter += ' AND b."createdAt" <= :endDate';
        dateReplacements.endDate = endDate;
      }
    }

    // Get room tax data
    const roomTaxData = await sequelize.query(
      `
            SELECT 
                'Room Charges' as category,
                SUM(b.room_charges) as base_amount,
                SUM(b.room_gst) as tax_amount,
                SUM(b.total_room_amount) as total_amount,
                COUNT(b.id) as transaction_count
            FROM "billings" b
            WHERE b.hotel_id = :hotel_id ${dateFilter}
        `,
      {
        replacements: dateReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Get food tax data
    const foodTaxData = await sequelize.query(
      `
            SELECT 
                'Food Charges' as category,
                SUM(b.food_charges) as base_amount,
                SUM(b.food_gst) as tax_amount,
                SUM(b.total_food_amount) as total_amount,
                COUNT(b.id) as transaction_count
            FROM "billings" b
            WHERE b.hotel_id = :hotel_id ${dateFilter}
        `,
      {
        replacements: dateReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Get spa tax data
    const spaTaxData = await sequelize.query(
      `
            SELECT 
                'Spa Charges' as category,
                SUM(b.spa_charges) as base_amount,
                SUM(b.spa_gst) as tax_amount,
                SUM(b.total_spa_amount) as total_amount,
                COUNT(b.id) as transaction_count
            FROM "billings" b
            WHERE b.hotel_id = :hotel_id ${dateFilter}
        `,
      {
        replacements: dateReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Get overall tax summary
    const taxSummary = await sequelize.query(
      `
            SELECT 
                SUM(b.room_charges + b.food_charges + b.spa_charges) as total_base_amount,
                SUM(b.room_gst + b.food_gst + b.spa_gst) as total_tax_amount,
                SUM(b.total_room_amount + b.total_food_amount + b.total_spa_amount) as total_amount,
                COUNT(b.id) as total_transactions
            FROM "billings" b
            WHERE b.hotel_id = :hotel_id ${dateFilter}
        `,
      {
        replacements: dateReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Get monthly tax breakdown
    const monthlyTaxBreakdown = await sequelize.query(
      `
            SELECT 
                DATE_TRUNC('month', b."createdAt") as month,
                SUM(b.room_charges + b.food_charges + b.spa_charges) as base_amount,
                SUM(b.room_gst + b.food_gst + b.spa_gst) as tax_amount,
                SUM(b.total_room_amount + b.total_food_amount + b.total_spa_amount) as total_amount
            FROM "billings" b
            WHERE b.hotel_id = :hotel_id ${dateFilter}
            GROUP BY DATE_TRUNC('month', b."createdAt")
            ORDER BY month DESC
            LIMIT 12
        `,
      {
        replacements: dateReplacements,
        type: sequelize.QueryTypes.SELECT,
      }
    );

    // Helper function to calculate GST percentage
    const calculateGstPercentage = (taxAmount, baseAmount) => {
      if (!baseAmount || baseAmount === 0) return 0;
      return ((taxAmount / baseAmount) * 100).toFixed(2);
    };

    // Process category breakdown with GST percentage
    const processCategoryData = (data) => {
      const baseAmount = parseFloat(data?.base_amount) || 0;
      const taxAmount = parseFloat(data?.tax_amount) || 0;
      return {
        category: data?.category || "",
        base_amount: baseAmount,
        tax_amount: taxAmount,
        total_amount: parseFloat(data?.total_amount) || 0,
        transaction_count: parseInt(data?.transaction_count) || 0,
        gst_percentage: calculateGstPercentage(taxAmount, baseAmount),
      };
    };

    const roomData = processCategoryData(roomTaxData[0]);
    const foodData = processCategoryData(foodTaxData[0]);
    const spaData = processCategoryData(spaTaxData[0]);

    const summaryData = taxSummary[0] || {
      total_base_amount: 0,
      total_tax_amount: 0,
      total_amount: 0,
      total_transactions: 0,
    };

    const totalBaseAmount = parseFloat(summaryData.total_base_amount) || 0;
    const totalTaxAmount = parseFloat(summaryData.total_tax_amount) || 0;

    return {
      categoryBreakdown: [roomData, foodData, spaData],
      summary: {
        ...summaryData,
        total_base_amount: totalBaseAmount,
        total_tax_amount: totalTaxAmount,
        total_amount: parseFloat(summaryData.total_amount) || 0,
        total_transactions: parseInt(summaryData.total_transactions) || 0,
        gst_percentage: calculateGstPercentage(totalTaxAmount, totalBaseAmount),
      },
      monthlyBreakdown: monthlyTaxBreakdown.map((month) => {
        const monthBaseAmount = parseFloat(month.base_amount) || 0;
        const monthTaxAmount = parseFloat(month.tax_amount) || 0;
        return {
          month: month.month,
          base_amount: monthBaseAmount,
          tax_amount: monthTaxAmount,
          total_amount: parseFloat(month.total_amount) || 0,
          gst_percentage: calculateGstPercentage(
            monthTaxAmount,
            monthBaseAmount
          ),
        };
      }),
    };
  } catch (error) {
    console.error("Error in getTaxInsights:", error);
    return {
      categoryBreakdown: [],
      summary: {
        total_base_amount: 0,
        total_tax_amount: 0,
        total_amount: 0,
        total_transactions: 0,
      },
      monthlyBreakdown: [],
    };
  }
};
