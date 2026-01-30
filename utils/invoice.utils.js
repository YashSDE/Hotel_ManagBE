export const calculateRoomCharges = (reservation) => {
    if (!reservation) return 0;
    return (reservation.number_of_nights * (reservation.room?.tariff || 0)) + 
           (reservation.food_charges || 0);
  };
  
  export const calculateSpaCharges = (spa) => {
    return spa ? Number(spa.SpaService?.price || 0) : 0;
  };
  
  export const calculateRestaurantCharges = (customer) => {
    if (!customer?.CustomerMenus) return 0;
    return customer.CustomerMenus.reduce((total, item) => 
      total + (Number(item.HotelMenu?.cost || 0) * Number(item.quantity || 0)), 0);
  };
  
  export const formatGuestDetails = (guest) => ({
    name: `${guest.first_name} ${guest.last_name}`,
    mobile: guest.mobile_number,
    email: guest.email,
    arrive_from: guest.arrive_from,
    departure_to: guest.departure_to,
    nationality: guest.nationality,
    gender: guest.gender,
    age: guest.age,
    vehicle_number: guest.vehicle_number,
    date_of_birth: guest.date_of_birth,
    address: guest.address
  });
  
  export const formatRoomDetails = (reservation) => {
    if (!reservation) return null;
    return {
      reservation_id: reservation.reservation_id,
      check_in: reservation.check_in_date,
      check_out: reservation.check_out_date,
      nights: reservation.number_of_nights,
      room_number: reservation.room?.room_number,
      room_type: reservation.room?.room_type,
      ac_type: reservation.room?.ac_no_ac,
      rate_per_night: reservation.room?.tariff,
      payment_mode: reservation.payment_mode,
      remark: reservation.remark,
      food_charges: reservation.food_charges
    };
  };
  
  export const formatSpaDetails = (spa) => {
    if (!spa) return null;
    return {
      service: spa.SpaService?.service_name,
      date: spa.appointment_time,
      duration: spa.SpaService?.duration,
      therapist: spa.therapist_name,
      status: spa.status,
      amount: spa.SpaService?.price
    };
  };
  
  export const formatRestaurantDetails = (customer) => {
    if (!customer?.CustomerMenus) return [];
  return  customer.CustomerMenus?.map(customerMenu => ({
        item: customerMenu.HotelMenu.dish,
        category: customerMenu.HotelMenu.type,
        quantity: customerMenu.quantity,
        rate: customerMenu.HotelMenu.cost,
        amount: Number(customerMenu.HotelMenu.cost) * Number(customerMenu.quantity)
      })) || []
  };

  
