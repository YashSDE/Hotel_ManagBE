import sequelize from "../config/database.js";

export const setHotelContext = (req, res, next) => {
  try {
    req.dbContext = {
      hotel_id: req.hotelId || req.user?.hotel_id,
      user_role: req.user?.role || 'GUEST',
      user_id: req.user?.id
    };
    if(req.user.role === "SUBADMIN" ||req.user.role === "ADMIN"  ){
      
    }else{
    if (!req.dbContext.hotel_id ) {
      return res.status(401).json({
        success: false,
        message: "Hotel context not found. Please ensure user is properly authenticated."
      });
    }
  }
    next();
  } catch (err) {
    return res.status(500).json({ success: false, message: "Context error" });
  }
};

export const setDatabaseContext = async (req, res, next) => {
  try {
    if (req.dbContext) {
      const hotelId = req.dbContext.hotel_id ?? '';
      const role = req.dbContext.user_role ?? '';
      await sequelize.query(`SET app.current_hotel_id = '${hotelId}'`);
      await sequelize.query(`SET app.current_user_role = '${role}'`);
    }
    next();
  } catch (err) {
    return res.status(500).json({ success: false, message: "DB context error" });
  }
};


