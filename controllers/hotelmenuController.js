import HotelMenu from "../models/hotelmenu.js";

export const createMenu = async (req, res) => {
  try {
    const { type, dish, cost, gst } = req.body;
    // console.log(loggedInUser, "loggedInUser21");

    // const createdBy = req.user.id;
    // const updatedBy = req.user.id;

    if (!dish) {
      return res.status(400).json({ error: "dish are required." });
    }

    const newMenuItem = await HotelMenu.create({
      type,
      dish,
      hotel_id: req.hotelId,
      cost,
      gst: gst || 0,
      isActive: true,
      // createdBy: createdBy,
      // updatedBy: updatedBy,
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully.",
      data: newMenuItem,
    });
  } catch (error) {
    console.error("Error creating menu item:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while creating the menu item.",
      error,
    });
  }
};

export const getAllMenuItems = async (req, res) => {
  try {
    const { page = 1, limit = 5000 } = req.query;
    const loggedInHotelId = req.user.hotel_id;

    const offset = (page - 1) * limit;

    const { count, rows: menuItems } = await HotelMenu.findAndCountAll({
      offset: parseInt(offset),
      limit: parseInt(limit),
      where: {
        isActive: true,
        hotel_id: loggedInHotelId,
      },
    });

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      message: "Menu items fetched successfully.",
      data: menuItems,
      pagination: {
        totalItems: count,
        currentPage: parseInt(page),
        totalPages,
        pageSize: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while fetching the menu items.",
    });
  }
};

export const getMenuById = async (req, res) => {
  try {
    const { id } = req.params;

    const menuItem = await HotelMenu.findByPk(id);

    if (!menuItem) {
      return res.status(404).json({ error: "Menu item not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Menu item fetched successfully.",
      data: menuItem,
    });
  } catch (error) {
    console.error("Error fetching menu item:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while fetching the menu item.",
    });
  }
};

export const updateMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, dish, cost, isActive, gst } = req.body;
    const updatedBy = req.user?.id || null;
    const loggedInUser = req.user.hotel_id;

    const menuItem = await HotelMenu.findByPk(id);

    if (!menuItem) {
      return res.status(404).json({ error: "Menu item not found." });
    }

    await menuItem.update({
      type,
      dish,
      hotel_id: req.hotelId,
      cost,
      gst: gst || menuItem.gst,
      isActive,
      updatedBy,
    });

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully.",
      data: menuItem,
    });
  } catch (error) {
    console.error("Error updating menu item:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while updating the menu item.",
    });
  }
};

export const DeleteMenu = async (req, res) => {
  try {
    const { id } = req.params;

    const menuItem = await HotelMenu.findByPk(id);

    if (!menuItem) {
      return res.status(404).json({ error: "Menu item not found." });
    }

    await menuItem.update({
      isActive: false,
    });

    return res.status(200).json({
      success: true,
      message: "Menu item deactivated successfully.",
    });
  } catch (error) {
    console.error("Error deactivating menu item:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while deactivating the menu item.",
    });
  }
};
