import { Op } from "sequelize";
import sequelize from "../config/database.js";

/**
 * Generate next invoice number for a specific bill type and hotel
 * @param {string} billType - Type of bill ('checkout', 'spa', 'restaurant')
 * @param {number} hotelId - Hotel ID
 * @returns {number} Next invoice number
 */
// export const generateNextInvoiceNumber = async (billType, hotelId) => {
//   const t = await sequelize.transaction();

//   try {
//     let tableName;
//     let prefix;

//     // Determine table and prefix based on bill type
//     switch (billType) {
//       case "checkout":
//         tableName = "billings";
//         prefix = "INV";
//         break;
//       case "spa":
//   tableName = "spa_billings";
//   prefix = "SPA";
//   break;
        
//       case "restaurant":
//         tableName = "food_billings";
//         prefix = "RES";
//         break;
//       default:
//         throw new Error(`Invalid bill type: ${billType}`);
//     }

//     // Format hotel ID with padding (same as in formatInvoiceNumber)
//     const hotelPrefix = hotelId.toString().padStart(3, "0");
//     const prefixPattern = `${prefix}-${hotelPrefix}-%`;

//     // Get the highest invoice number for this hotel and bill type
//     // Extract the sequence number using SPLIT_PART (splits by '-' and gets 3rd part)
//     // Format: PREFIX-HOTELID-SEQUENCE (e.g., SPA-040-0001)
//     const result = await sequelize.query(
//       `SELECT MAX(
//         CASE 
//           WHEN SPLIT_PART(invoice_number, '-', 3) ~ '^[0-9]+$'
//           THEN CAST(SPLIT_PART(invoice_number, '-', 3) AS INTEGER)
//           ELSE NULL
//         END
//       ) as max_invoice 
//        FROM ${tableName} 
//        WHERE hotel_id = :hotelId 
//          AND invoice_number IS NOT NULL 
//          AND invoice_number LIKE :prefixPattern`,
//       {
//         replacements: {
//           hotelId,
//           prefixPattern,
//         },
//         type: sequelize.QueryTypes.SELECT,
//         transaction: t,
//       }
//     );

//     // Handle case where no invoice numbers exist yet
//     const maxInvoice = result[0]?.max_invoice ?? null;
//     console.log(
//       `[Invoice Number] Hotel: ${hotelId}, Type: ${billType}, Prefix: ${prefixPattern}, Current Max: ${maxInvoice}`
//     );
//     const nextInvoiceNumber =
//       maxInvoice !== null && !isNaN(maxInvoice) ? maxInvoice + 1 : 1;
//     console.log(`[Invoice Number] Next number: ${nextInvoiceNumber}`);

//     await t.commit();
//     return nextInvoiceNumber;
//   } catch (error) {
//     await t.rollback();
//     console.error(`Error generating invoice number for ${billType}:`, error);
//     throw error;
//   }
// };


export const generateNextInvoiceNumber = async (billType, hotelId) => {
  let tableName;
  let prefix;

  switch (billType) {
    case "spa":
      tableName = "spa_billings";
      prefix = "SPA";
      break;
    case "checkout":
      tableName = "billings";
      prefix = "INV";
      break;
    case "restaurant":
      tableName = "food_billings";
      prefix = "RES";
      break;
    default:
      throw new Error("Invalid bill type");
  }

  const hotelPrefix = hotelId.toString().padStart(3, "0");
  const prefixPattern = `${prefix}-${hotelPrefix}-%`;

  const result = await sequelize.query(
    `
    SELECT MAX(
      CAST(SPLIT_PART(invoice_number, '-', 3) AS INTEGER)
    ) AS max_invoice
    FROM ${tableName}
    WHERE hotel_id = :hotelId
      AND invoice_number LIKE :prefixPattern
    `,
    {
      replacements: { hotelId, prefixPattern },
      type: sequelize.QueryTypes.SELECT,
    }
  );

  const maxInvoice = result[0]?.max_invoice;
  return maxInvoice ? maxInvoice + 1 : 1;
};


/**
 * Format invoice number with prefix based on bill type
 * @param {number} invoiceNumber - The invoice number
 * @param {string} billType - Type of bill ('checkout', 'spa', 'restaurant')
 * @param {number} hotelId - Hotel ID
 * @returns {string} Formatted invoice number
 */
export const formatInvoiceNumber = (invoiceNumber, billType, hotelId) => {
  const prefixes = {
    checkout: "INV",
    spa: "SPA",
    restaurant: "RES",
  };

  const prefix = prefixes[billType] || "INV";
  const paddedNumber = invoiceNumber.toString().padStart(4, "0");
  const hotelPrefix = hotelId.toString().padStart(3, "0");

  return `${prefix}-${hotelPrefix}-${paddedNumber}`;
};
