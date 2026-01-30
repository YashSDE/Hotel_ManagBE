import cron from 'node-cron';
import Hotel from '../models/hotel.js';
import User from '../models/user.js';
import Employee from '../models/employee.js';
import sequelize from '../config/database.js';

/**
 * Cron job to check and deactivate hotels that have exceeded 365 days since approval
 * Runs daily at 12:00 PM
 */
const hotelDeactivationCron = cron.schedule('0 12 * * *', async () => {
  console.log('Starting daily hotel deactivation check...');
  
  try {
    // Calculate the date 365 days ago
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 365);

    // Find all active hotels that were approved more than 365 days ago
    const expiredHotels = await Hotel.findAll({
      where: {
        isActive: true,
        status: 'Approved',
        approval_date: {
          [sequelize.Sequelize.Op.lt]: cutoffDate
        }
      },
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'hotel_id']
        }
      ]
    });

    console.log(`Found ${expiredHotels.length} hotels to deactivate`);

    if (expiredHotels.length > 0) {
      // Begin transaction for batch deactivation
      const transaction = await sequelize.transaction();

      try {
        for (const hotel of expiredHotels) {
          console.log(`Deactivating hotel: ${hotel.hotel_name} (ID: ${hotel.hotel_id})`);
          
          // Deactivate the hotel
          await Hotel.update(
            { 
              isActive: false,
              status: 'Expired'
            },
            { 
              where: { hotel_id: hotel.hotel_id },
              transaction 
            }
          );

          // Deactivate hotel owner
          if (hotel.owner) {
            await User.update(
              { isActive: false },
              { 
                where: { id: hotel.owner.id },
                transaction 
              }
            );
          }

          // Deactivate all employees of this hotel
          await Employee.update(
            { isActive: false },
            { 
              where: { hotel_id: hotel.hotel_id },
              transaction 
            }
          );

          console.log(`Successfully deactivated hotel: ${hotel.hotel_name} and all associated users/employees`);
        }

        await transaction.commit();
        console.log(`Successfully deactivated ${expiredHotels.length} hotels and their associated users/employees`);
        
      } catch (error) {
        await transaction.rollback();
        console.error('Error during batch deactivation:', error);
      }
    } else {
      console.log('No hotels found for deactivation');
    }

  } catch (error) {
    console.error('Error in hotel deactivation cron job:', error);
  }
}, {
  scheduled: false, // Don't start automatically
  timezone: "Asia/Kolkata" // Adjust timezone as needed
});

/**
 * Start the cron job
 */
export const startHotelDeactivationCron = () => {
  console.log('Starting hotel deactivation cron job...');
  hotelDeactivationCron.start();
  console.log('Hotel deactivation cron job started. Will run daily at 12:00 PM');
};

/**
 * Stop the cron job
 */
export const stopHotelDeactivationCron = () => {
  console.log('Stopping hotel deactivation cron job...');
  hotelDeactivationCron.stop();
  console.log('Hotel deactivation cron job stopped');
};

/**
 * Get cron job status
 */
export const getCronJobStatus = () => {
  return {
    running: hotelDeactivationCron.running,
    scheduled: hotelDeactivationCron.scheduled,
    lastExecution: hotelDeactivationCron.lastExecution
  };
};

/**
 * Manually trigger the hotel deactivation process (for testing)
 */
export const manualHotelDeactivation = async () => {
  console.log('Manual hotel deactivation triggered...');
  
  try {
    // Calculate the date 365 days ago
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 365);

    // Find all active hotels that were approved more than 365 days ago
    const expiredHotels = await Hotel.findAll({
      where: {
        isActive: true,
        status: 'Approved',
        approval_date: {
          [sequelize.Sequelize.Op.lt]: cutoffDate
        }
      },
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'hotel_id']
        }
      ]
    });

    console.log(`Found ${expiredHotels.length} hotels to deactivate`);

    if (expiredHotels.length > 0) {
      // Begin transaction for batch deactivation
      const transaction = await sequelize.transaction();

      try {
        for (const hotel of expiredHotels) {
          console.log(`Deactivating hotel: ${hotel.hotel_name} (ID: ${hotel.hotel_id})`);
          
          // Deactivate the hotel
          await Hotel.update(
            { 
              isActive: false,
              status: 'Expired'
            },
            { 
              where: { hotel_id: hotel.hotel_id },
              transaction 
            }
          );

          // Deactivate hotel owner
          if (hotel.owner) {
            await User.update(
              { isActive: false },
              { 
                where: { id: hotel.owner.id },
                transaction 
              }
            );
          }

          // Deactivate all employees of this hotel
          await Employee.update(
            { isActive: false },
            { 
              where: { hotel_id: hotel.hotel_id },
              transaction 
            }
          );

          console.log(`Successfully deactivated hotel: ${hotel.hotel_name} and all associated users/employees`);
        }

        await transaction.commit();
        console.log(`Successfully deactivated ${expiredHotels.length} hotels and their associated users/employees`);
        return { success: true, deactivatedCount: expiredHotels.length, hotels: expiredHotels };
        
      } catch (error) {
        await transaction.rollback();
        console.error('Error during batch deactivation:', error);
        return { success: false, error: error.message };
      }
    } else {
      console.log('No hotels found for deactivation');
      return { success: true, deactivatedCount: 0, message: 'No hotels found for deactivation' };
    }

  } catch (error) {
    console.error('Error in manual hotel deactivation:', error);
    return { success: false, error: error.message };
  }
};

export default hotelDeactivationCron;
