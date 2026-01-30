import nodemailer from "nodemailer";
import dotenv from "dotenv";
// import logger from "../config/logger.js";

dotenv.config();

// Create reusable transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.office365.com',
  port: process.env.SMTP_PORT || 587,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export const sendMail = async (options) => {
  try {
    // Set default from address if not provided
    const from = options.from || process.env.SMTP_FROM || 'dtmon@drihtentechnology.com';
    
    // Validate required fields
    if (!options.to) {
      throw new Error("Recipient email (to) is required");
    }

    if (!options.subject) {
      throw new Error("Email subject is required");
    }

    if (!options.text && !options.html) {
      throw new Error("Either text or html content is required");
    }

    // Prepare mail options
    const mailOptions = {
      from,
      to: options.to,
      subject: options.subject,
      ...(options.text && { text: options.text }),
      ...(options.html && { html: options.html }),
      ...(options.attachments && { attachments: options.attachments }),
    };

    // Send mail
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.messageId);
    // logger.info(`Email sent successfully:, ${info.messageId}`);
    return info;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
};

// Verify connection configuration on startup
transporter.verify(function (error, success) {
  if (error) {
    console.log("SMTP connection error:", error);
  } else {
    console.log("SMTP server is ready to take our messages");
  }
});

export { transporter };

// await sendMail({
//   // to: 'pdantkale22@gmail.com' ,
//   subject: `CEAT Signature Drive Offer - Daily MIS - ${formattedDate}`,
//   html: htmlContent
// });
