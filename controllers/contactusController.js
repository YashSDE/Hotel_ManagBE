import Contactus from "../models/contactus.js";

// Create a new contact message
export const createContactMessage = async (req, res) => {
  try {
    const { email, message } = req.body;

    // Validate required fields
    if (!email || !message) {
      return res.status(400).json({
        success: false,
        message: "Email and message are required.",
      });
    }

    // Create the contact message
    const contactMessage = await Contactus.create({
      email,
      message,
      status: "NEW",
    });

    return res.status(201).json({
      success: true,
      message: "Contact message created successfully.",
      data: contactMessage,
    });
  } catch (error) {
    console.error("Error creating contact message:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while creating the contact message.",
      error: error.message,
    });
  }
};

// Get all contact messages with pagination
export const getAllContactMessages = async (req, res) => {
  try {
    // Extract pagination parameters from query string
    const { page = 1, limit = 10, status } = req.body;

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }

    // Fetch contact messages with pagination
    const { count, rows: contactMessages } = await Contactus.findAndCountAll({
      where: whereClause,
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [["createdAt", "DESC"]],
    });

    // Return paginated response
    res.status(200).json({
      success: true,
      message: "Contact messages retrieved successfully.",
      data: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        contactMessages,
      },
    });
  } catch (error) {
    console.error("Error retrieving contact messages:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while retrieving contact messages.",
      error: error.message,
    });
  }
};

// Get a single contact message by ID
export const getContactMessageById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Contact message ID is required.",
      });
    }

    const contactMessage = await Contactus.findByPk(id);

    if (!contactMessage) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact message retrieved successfully.",
      data: contactMessage,
    });
  } catch (error) {
    console.error("Error retrieving contact message:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while retrieving the contact message.",
      error: error.message,
    });
  }
};

// Update contact message status
export const updateContactMessageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Contact message ID is required.",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required.",
      });
    }

    // Validate status value
    const validStatuses = ["NEW", "INPROGRESS", "CLOSED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: NEW, INPROGRESS, CLOSED",
      });
    }

    // Find and update the contact message
    const [updatedRows] = await Contactus.update(
      { status },
      { where: { id } }
    );

    if (updatedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    // Fetch the updated contact message
    const updatedContactMessage = await Contactus.findByPk(id);

    return res.status(200).json({
      success: true,
      message: "Contact message status updated successfully.",
      data: updatedContactMessage,
    });
  } catch (error) {
    console.error("Error updating contact message status:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while updating the contact message status.",
      error: error.message,
    });
  }
};

// Update contact message (full update)
export const updateContactMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, message, status } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Contact message ID is required.",
      });
    }

    // Validate status if provided
    if (status) {
      const validStatuses = ["NEW", "INPROGRESS", "CLOSED"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status. Must be one of: NEW, INPROGRESS, CLOSED",
        });
      }
    }

    // Build update object
    const updateData = {};
    if (email !== undefined) updateData.email = email;
    if (message !== undefined) updateData.message = message;
    if (status !== undefined) updateData.status = status;

    // Find and update the contact message
    const [updatedRows] = await Contactus.update(updateData, { where: { id } });

    if (updatedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    // Fetch the updated contact message
    const updatedContactMessage = await Contactus.findByPk(id);

    return res.status(200).json({
      success: true,
      message: "Contact message updated successfully.",
      data: updatedContactMessage,
    });
  } catch (error) {
    console.error("Error updating contact message:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while updating the contact message.",
      error: error.message,
    });
  }
};

// Delete contact message
export const deleteContactMessage = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Contact message ID is required.",
      });
    }

    // Find and delete the contact message
    const deletedRows = await Contactus.destroy({
      where: { id },
    });

    if (deletedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact message deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting contact message:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while deleting the contact message.",
      error: error.message,
    });
  }
};

// Get contact messages by status
export const getContactMessagesByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Validate status
    const validStatuses = ["NEW", "INPROGRESS", "CLOSED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: NEW, INPROGRESS, CLOSED",
      });
    }

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    // Fetch contact messages with pagination
    const { count, rows: contactMessages } = await Contactus.findAndCountAll({
      where: { status },
      offset: parseInt(offset),
      limit: parseInt(limit),
      order: [["createdAt", "DESC"]],
    });

    // Return paginated response
    res.status(200).json({
      success: true,
      message: `Contact messages with status ${status} retrieved successfully.`,
      data: {
        total: count,
        pages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        contactMessages,
      },
    });
  } catch (error) {
    console.error("Error retrieving contact messages by status:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while retrieving contact messages by status.",
      error: error.message,
    });
  }
};
