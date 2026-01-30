import Guest from "./guest.js";
import { Reservation } from "./reservation.js";
import Room from "./room.js";
import Hotel from "./hotel.js";
import RoomHistory from "./RoomHistory.js";
import User from "./user.js";
import Employee from "./employee.js";
import SpaAppointment from "./SpaAppointment.js";
import SpaService from "./SpaService.js";
import SpaBilling from "./spaBilling.js";
import Customer from "./customer.js";
import HotelMenu from "./hotelmenu.js";
import CustomerMenu from "./customermenuitem.js";

// Guest associations
Guest.hasMany(Reservation, {
  foreignKey: "guest_id",
  as: "guest_reservations",
});

// Reservation associations
Reservation.belongsTo(Guest, { foreignKey: "guest_id", as: "guest" });
Reservation.belongsTo(Room, { foreignKey: "room_id", as: "room" });
Reservation.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotel" });

// Room associations
Room.hasMany(Reservation, { foreignKey: "room_id", as: "room_reservations" });
Room.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotel" });

// Hotel associations
Hotel.hasMany(Room, { foreignKey: "hotel_id", as: "hotel_rooms" });
Hotel.hasMany(Reservation, {
  foreignKey: "hotel_id",
  as: "hotel_reservations",
});
Hotel.hasMany(Guest, { foreignKey: "hotel_id", as: "hotel_guests" });

// RoomHistory associations
RoomHistory.belongsTo(Room, { foreignKey: "room_id", as: "room_details" });
RoomHistory.belongsTo(User, { foreignKey: "changedBy", as: "changed_by_user" });
RoomHistory.belongsTo(Reservation, {
  foreignKey: "reservation_id",
  as: "reservation_details",
});

// Hotel and Employee association
Hotel.hasMany(Employee, { foreignKey: "hotel_id", as: "employees" });
Employee.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotel" });

// Hotel and SpaAppointment associations
Hotel.hasMany(SpaAppointment, { foreignKey: "hotel_id", as: "appointments" });
SpaAppointment.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotel" });

// SpaAppointment and SpaService associations (many-to-many)
SpaAppointment.belongsToMany(SpaService, {
  through: "AppointmentServices",
  foreignKey: "appointment_id",
  as: "services",
});

SpaService.belongsToMany(SpaAppointment, {
  through: "AppointmentServices",
  foreignKey: "service_id",
  as: "appointments",
});

// Guest and SpaAppointment association
SpaAppointment.belongsTo(Guest, { foreignKey: "guest_id", as: "spa_guest" });
Guest.hasMany(SpaAppointment, {
  foreignKey: "guest_id",
  as: "spa_appointments",
});

// SpaAppointment and SpaBilling association
SpaAppointment.hasMany(SpaBilling, {
  foreignKey: "appointment_id",
  as: "billing",
});
SpaBilling.belongsTo(SpaAppointment, {
  foreignKey: "appointment_id",
  as: "appointment",
});

// Guest and Customer associations
Guest.hasMany(Customer, {
  foreignKey: "guest_id",
  as: "customers",
});

Customer.hasMany(CustomerMenu, {
  foreignKey: "customer_id",
});

CustomerMenu.belongsTo(HotelMenu, {
  foreignKey: "menuId",
});

Customer.belongsTo(Guest, {
  foreignKey: "guest_id",
  as: "guest",
});

// Customer and HotelMenu associations through CustomerMenu
Customer.belongsToMany(HotelMenu, {
  through: "customer_menu",
  foreignKey: "customer_id",
});

HotelMenu.belongsToMany(Customer, {
  through: "customer_menu",
  foreignKey: "menuId",
});

export default function initializeAssociations() {
  // This function can be called after all models are loaded
  console.log("Associations initialized");
}
