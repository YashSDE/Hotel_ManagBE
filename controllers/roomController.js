import { Op, where } from "sequelize";
import Room from "../models/room.js";
import Hotel from "../models/hotel.js";
import Users from "../models/user.js";
import RoomHistory from "../models/RoomHistory.js";
import Reservation from "../models/reservation.js";
import Guest from "../models/guest.js";

// export const createRoom = async (req, res) => {
//   const loggedInUserId = req.user.createdBy;
//   const isAdmin = req.user.role === 'ADMIN';

//   try {
//     const {
//       hotel_id,
//       room_type,
//       ac_no_ac,
//       roomstatus,
//       tariff,
//       room_name
//     } = req.body;

//     // Verify hotel ownership
//     const hotel = await Hotel.findOne({
//       where: {
//         hotel_id: hotel_id,
//       }
//     });

//     if (!hotel) {
//       return res.status(403).json({ message: "You are not authorized to add rooms to this hotel" });
//     }

//     // Get total count of existing rooms for this hotel
//     const { count: existingRoomsCount } = await Room.findAndCountAll({
//       where: { hotel_id }
//     });

//     // Check if adding a new room would exceed the hotel's total_rooms limit
//     if (existingRoomsCount >= hotel.total_rooms) {
//       return res.status(403).json({ 
//         success: false,
//         message: "Cannot create more rooms - hotel room limit reached. Contact hotel owner to increase limit."
//       });
//     }

//     // Get last room number for this hotel
//     const lastRoom = await Room.findOne({
//       where: { hotel_id },
//       order: [["room_id", "DESC"]],
//     });

//     // Generate new room number
//     const lastRoomNumber = lastRoom ? parseInt(lastRoom.room_number.slice(-3)) : 0;
//     const newRoomNumber = `H${hotel_id.toString().padStart(3, '0')}${String(lastRoomNumber + 1).padStart(3, '0')}`;

//     // Create new room
//     const room = await Room.create({
//       hotel_id,
//       room_number: newRoomNumber,
//       room_type,
//       ac_no_ac,
//       roomstatus,
//       tariff,
//       room_name,
//       createdBy: loggedInUserId,
//       updatedBy: loggedInUserId,
//     });

//     return res.status(201).json({ 
//       success: true,
//       message: "Room created successfully", 
//       room 
//     });

//   } catch (error) {
//     console.error(error);
//     return res.status(500).json({ 
//       success: false,
//       message: "Error creating room", 
//       error: error.message 
//     });
//   }
// };


// get the the rooms as per hotels by hotel id and using the logged in user id


export const createRoom = async (req, res) => {
  const loggedInUserId = req.user.createdBy;
  const isAdmin = req.user.role === 'ADMIN';

  try {
    const {
      // hotel_id,
      room_type,
      ac_no_ac,
      roomstatus,
      tariff,
      room_name,
      room_number
    } = req.body;

    const hotel_id = req.hotelId;

    // Verify hotel ownership
    const hotel = await Hotel.findOne({
      where: {
        hotel_id: hotel_id,
      }
    });

    if (!hotel) {
      return res.status(403).json({ message: "You are not authorized to add rooms to this hotel" });
    }

    // Get total count of existing rooms for this hotel
    const { count: existingRoomsCount } = await Room.findAndCountAll({
      where: { hotel_id }
    });

    // Check if adding a new room would exceed the hotel's total_rooms limit
    if (existingRoomsCount >= hotel.total_rooms) {
      return res.status(403).json({ 
        success: false,
        message: "Cannot create more rooms - hotel room limit reached. Contact hotel owner to increase limit."
      });
    }

    // Create new room with manually provided room number
    const room = await Room.create({
      hotel_id,
      room_number,
      room_type,
      ac_no_ac,
      roomstatus,
      tariff,
      room_name,
      createdBy: loggedInUserId,
      updatedBy: loggedInUserId,
    });

    return res.status(201).json({ 
      success: true,
      message: "Room created successfully", 
      room 
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ 
      success: false,
      message: "Error creating room", 
      error: error.message 
    });
  }
};

export const getAllRooms = async (req, res) => {

  const { page = 1, pageSize = 10, } = req.body;
  const {  room_type, roomstatus } =req.body;
  // console.log("1234",req.user)
  // const loggedInUserId = req.user.hotel_id;
  const hotel_id = req.user.hotel_id;

  
  const isAdmin = req.user.role === 'ADMIN'; // Updated to match exact role name

  // console.log(isAdmin)

  const offset = (page - 1) * pageSize;
  const limit = parseInt(pageSize);

  try {
    let whereClause = {};
    
    // For regular hotel owners
    if (!isAdmin) {
      const userHotel = await Hotel.findOne({
        where: { hotel_id: hotel_id ,
         
        }
      });
      
      if (userHotel) {
        whereClause.hotel_id = userHotel.hotel_id;
      }
    }
    // For admin, only add hotel_id filter if specifically requested
    else if (hotel_id) {
      whereClause.hotel_id = hotel_id;
    }

    // Add other filters
    if (room_type) whereClause.room_type = room_type;
    if (roomstatus) whereClause.roomstatus = roomstatus;

    const rooms = await Room.findAndCountAll({
      where: whereClause,
      distinct: true,
      include: [{
        model: Hotel,
        attributes: ["hotel_id", "hotel_name"]
      }],
      offset,
      limit,
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      data: rooms.rows,
      totalRooms: rooms.count,
      totalPages: Math.ceil(rooms.count / pageSize),
      currentPage: parseInt(page)
    });

  } catch (error) {
    console.log('Errors12:', error);
    return res.status(500).json({ 
      success: false, 
      message: "Error fetching rooms", 
      error: error.message 
    });
  }
};


export const getAllRoomsWithoutPagination = async (req, res) => {

  const { page = 1, pageSize = 10, } = req.body;
  const {  room_type, roomstatus } =req.body;
  // console.log("1234",req.user)
  // const loggedInUserId = req.user.hotel_id;
  const hotel_id = req.user.hotel_id;

  
  const isAdmin = req.user.role === 'ADMIN'; // Updated to match exact role name

  // console.log(isAdmin)

  const offset = (page - 1) * pageSize;
  const limit = parseInt(pageSize);

  try {
    let whereClause = {};
    
    // For regular hotel owners
    if (!isAdmin) {
      const userHotel = await Hotel.findOne({
        where: { hotel_id: hotel_id ,
         
        }
      });
      
      if (userHotel) {
        whereClause.hotel_id = userHotel.hotel_id;
      }
    }
    // For admin, only add hotel_id filter if specifically requested
    else if (hotel_id) {
      whereClause.hotel_id = hotel_id;
    }

    // Add other filters
    if (room_type) whereClause.room_type = room_type;
    if (roomstatus) whereClause.roomstatus = roomstatus;

    const rooms = await Room.findAndCountAll({
      where: whereClause,
      distinct: true,
      include: [{
        model: Hotel,
        attributes: ["hotel_id", "hotel_name"]
      }],
      // offset,
      // limit,
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      data: rooms.rows,
      // totalRooms: rooms.count,
      // totalPages: Math.ceil(rooms.count / pageSize),
      // currentPage: parseInt(page)
    });

  } catch (error) {
    console.log('Errors12:', error);
    return res.status(500).json({ 
      success: false, 
      message: "Error fetching rooms", 
      error: error.message 
    });
  }
};


export const getRoomById = async (req, res) => {
  const { id } = req.params;
  const loggedInUserId = req.user.id;
  const isAdmin = req.user.role === 'ADMIN' || req.user.role === 'HOTEL_OWNER' || req.user.role === 'RECEPTIONIST';

  // show which user is loogged in and what is the role of that user in the response
  try {
    const room = await Room.findOne({
      where: { room_id: id },
      include: [{
        model: Hotel,
        attributes: ["hotel_id", "hotel_name","room_name", "createdBy"]
      }]
    });

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // For non-admin users, verify ownership
    if (!isAdmin && room.Hotel.createdBy !== loggedInUserId) {
      return res.status(403).json({ message: "Access denied. You can only view rooms from your hotel." });
    }
    const User = {
      name: req.user.name,
      role: req.user.role,
      id: req.user.id
    };

    return res.status(200).json({
      success: true,
      room,
      User
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching room",
      error: error.message
    });
  }
};

// update room for admin and hotel owner as per their hotel id 
export const updateRoom = async (req, res) => {
  const { id } = req.params;
  const {
    room_number,
    room_type,
    ac_no_ac,
    roomstatus,
    tariff,
    room_name
  } = req.body;
  const loggedInUserId = req.user.id;
  const isAdmin = req.user.role === 'ADMIN';

  try {
    const room = await Room.findOne({
      where: { room_id: id },
      include: [{
        model: Hotel,
        attributes: ["hotel_id", "hotel_name", "createdBy"]
      }]
    });

    if (!room) {
      return res.status(404).json({ 
        success: false,
        message: "Room not found" 
      });
    }

    // Verify ownership for non-admin users
    // if (!isAdmin && room.Hotel.createdBy !== loggedInUserId) {
    //   return res.status(403).json({ 
    //     success: false,
    //     message: "Access denied. You can only update rooms from your hotel." 
    //   });
    // }

    // Check if there's an active reservation for this room
    const activeReservation = await Reservation.findOne({
      where: {
        room_id: room.room_id,
        status: {
          [Op.in]: ['CONFIRMED', 'CHECKED_IN']
        }
      },
      include: [{
        model: Guest,
        as: 'guest',
        attributes: ['first_name', 'last_name', 'mobile_number', 'email']
      }]
    });

    // If trying to set room as AVAILABEL, check for active reservations
    if (roomstatus === 'AVAILABEL' && activeReservation) {
      return res.status(400).json({
        success: false,
        message: "Cannot set room as available - there is an active reservation",
        activeReservation
      });
    }

    // Store current room state in history before update
    await RoomHistory.create({
      room_id: room.room_id,
      room_number: room.room_number,
      room_type: room.room_type,
      ac_no_ac: room.ac_no_ac,
      roomstatus: room.roomstatus,
      tariff: room.tariff,
      changedBy: loggedInUserId,
      room_name: room.room_name,
      reservation_id: activeReservation?.reservation_id || null,
      changeTimestamp: new Date()
    });

    // Update room details
    const updates = {};
    if (room_number) updates.room_number = room_number;
    if (room_type) updates.room_type = room_type;
    if (ac_no_ac) updates.ac_no_ac = ac_no_ac;
    if (roomstatus) updates.roomstatus = roomstatus;
    if (tariff) updates.tariff = tariff;
    if (room_name) updates.room_name = room_name;
    updates.updatedBy = loggedInUserId;

    await room.update(updates);

    // If setting to AVAILABEL, ensure we clear any stale reservation references
    if (roomstatus === 'AVAILABEL') {
      // Update any pending reservations to CANCELLED
      await Reservation.update(
        { status: 'CANCELLED' },
        {
          where: {
            room_id: room.room_id,
            status: {
              [Op.in]: ['PENDING', 'CONFIRMED']
            }
          }
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Room updated successfully",
      room,
      activeReservation: activeReservation || null
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating room",
      error: error.message
    });
  }
};

// Delete a room
export const deleteRoom = async (req, res) => {
  const { id } = req.params;

  try {
    const room = await Room.findOne({ where: { room_id: id } });

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    await room.destroy();

    return res.status(200).json({ message: "Room deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error deleting room", error });
  }
};
