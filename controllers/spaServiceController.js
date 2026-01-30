import SpaService from "../models/SpaService.js";

export const createSpaService = async (req, res) => {
  //     console.log(req,"loggedInUserId21122")
  //   const loggedInUserId = req.user.id;

  try {
    const { service_name, price, duration, hotel_id, gst } = req.body;

    // console.log(service_name, price, duration,"asaseea")

    // Create a new spa service
    const spaService = await SpaService.create({
      service_name,
      price,
      duration,
      hotel_id: req.hotelId,
      gst: gst || 0,
      //   created_by: loggedInUserId,
      //   updated_by: loggedInUserId,
    });

    return res.status(201).json({
      success: true,
      message: "Spa service created successfully",
      spaService,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error creating spa service",
      error: error.message,
    });
  }
};

export const getAllSpaServices = async (req, res) => {
  const hotel_id = req.user.hotel_id;
  try {
    const spaServices = await SpaService.findAll({
      where: {
        hotel_id: hotel_id,
      },
      order: [["createdAt", "DESC"]],
    });
    return res.status(200).json({
      success: true,
      spaServices,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching spa services",
      error: error.message,
    });
  }
};

export const updateSpaService = async (req, res) => {
  const loggedInUserId = req.user.id;

  try {
    const { id } = req.params;
    const { service_name, price, duration, gst } = req.body;

    const existingService = await SpaService.findByPk(id);

    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const updatedService = await existingService.update({
      service_name,
      price,
      duration,
      gst: gst || existingService.gst,
    });

    return res.status(200).json({
      success: true,
      message: "Spa service updated successfully",
      data: updatedService,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating spa service",
      error: error.message,
    });
  }
};

// export const deleteSpaService = async (req, res) => {
//   try {
//     const {id}  = req.params;

//     const deletedCount = await SpaService.destroy({ where: { id } });

//     if (!deletedCount) {
//       return res.status(404).json({ success: false, message: "Service not found" });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Spa service deleted successfully",
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(500).json({
//       success: false,
//       message: "Error deleting spa service",
//       error: error.message,
//     });
//   }
// };

export const deleteSpaService = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate id
    if (!id || isNaN(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID provided",
      });
    }

    // First check if service exists
    const service = await SpaService.findByPk(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Spa service not found",
      });
    }

    // Perform the deletion
    await service.destroy();

    return res.status(200).json({
      success: true,
      message: "Spa service deleted successfully",
      data: {
        deletedServiceId: id,
      },
    });
  } catch (error) {
    console.error("Error in deleteSpaService:", error);

    // Handle specific database errors
    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete spa service as it is referenced by other records",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error while deleting spa service",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
