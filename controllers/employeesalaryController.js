import Salary from "../models/employeeSalary.js";
import Employee from "../models/employee.js";
import { Op } from "sequelize";

export const createSalary = async (req, res) => {
  const { EmployeeID, Month, AdvanceSalaryGiven, LeaveBalance, LeaveTaken } =
    req.body;
  const createdBy = req.user.id;
  const updatedBy = req.user.id;

  try {
    const formattedMonth = new Date(Month).toISOString().slice(0, 7);

    // Check if salary already exists for the month
    const existingSalary = await Salary.findOne({
      where: {
        EmployeeID,
        Month: formattedMonth,
      },
    });

    if (existingSalary) {
      return res.status(400).json({
        message: `Salary for ${formattedMonth} is already added.`,
      });
    }

    // Fetch the employee details
    const emp = await Employee.findOne({ where: { EmployeeID } });

    if (!emp) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const totalSalary = emp.BasicSalary + emp.Allowances - emp.Deductions;
    const advanceSalaryDeduction = AdvanceSalaryGiven || 0;
    const salaryAfterAdvance = totalSalary - advanceSalaryDeduction;
    const leaveDeduction = LeaveTaken * (emp.BasicSalary / 30);
    const salaryPaid = salaryAfterAdvance - leaveDeduction;
    const pendingSalary = totalSalary - salaryPaid - leaveDeduction;
    const leaveAdjustment = LeaveTaken * (emp.BasicSalary / 30);

    const newSalary = await Salary.create({
      EmployeeID,
      Month: formattedMonth,
      TotalSalary: totalSalary,
      AdvanceSalaryDeduction: advanceSalaryDeduction,
      SalaryAfterAdvance: salaryAfterAdvance,
      LeaveDeduction: leaveDeduction,
      PendingSalary: salaryPaid,
      SalaryPaid: pendingSalary,
      LeaveAdjustment: leaveAdjustment,
      AdvanceSalaryGiven: AdvanceSalaryGiven || 0, // New field
      LeaveBalance: LeaveBalance || 0, // New field
      LeaveTaken: LeaveTaken || 0, // New field
      createdBy,
      updatedBy,
      hotel_id: req.hotelId,
    });

    res.status(201).json({
      message: "Employee Salary created successfully",
      data: newSalary,
    });
  } catch (error) {
    console.error("Error creating salary:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAllSalary = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;

    const SalaryEmployee = await Salary.findAndCountAll({
      limit: parseInt(limit),
      offset: offset,
    });

    const totalPages = Math.ceil(SalaryEmployee.count / limit);

    res.status(200).json({
      message: "Employees Salary fetched successfully",
      data: SalaryEmployee.rows,
      pagination: {
        totalRecords: SalaryEmployee.count,
        totalPages,
        currentPage: page,
      },
    });
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getEmployeeSalaryId = async (req, res) => {
  const { SalaryID } = req.params;

  try {
    const salary = await Salary.findOne({
      where: { SalaryID: SalaryID },
      include: [
        {
          model: Employee,
          attributes: ["EmployeeID", "EmployeeName"],
        },
      ],
    });

    if (!salary) {
      return res.status(404).json({
        message: `Salary with ID ${SalaryID} not found`,
      });
    }

    const { EmployeeID, EmployeeName } = salary.Employee;

    res.status(200).json({
      message: "Employee Salary fetched successfully",
      data: {
        SalaryDetails: salary,
        EmployeeID,
        EmployeeName,
      },
    });
  } catch (error) {
    console.error("Error fetching employee Salary by ID:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateSalary = async (req, res) => {
  const {
    SalaryID,
    EmployeeID,
    Month,
    AdvanceSalaryGiven,
    LeaveBalance,
    LeaveTaken,
  } = req.body;

  try {
    // Fetch employee details
    const emp = await Employee.findOne({ where: { EmployeeID } });

    if (!emp) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const totalSalary = emp.BasicSalary + emp.Allowances - emp.Deductions;
    const advanceSalaryDeduction = AdvanceSalaryGiven || 0;
    const salaryAfterAdvance = totalSalary - advanceSalaryDeduction;
    const leaveDeduction = LeaveTaken * (emp.BasicSalary / 30);
    const salaryPaid = salaryAfterAdvance - leaveDeduction;
    const pendingSalary = totalSalary - salaryPaid - leaveDeduction;
    const leaveAdjustment = LeaveTaken * (emp.BasicSalary / 30);

    // Find the existing salary record for the employee and month
    const existingSalary = await Salary.findOne({
      where: { SalaryID },
    });

    if (existingSalary) {
      // Update the existing salary record
      existingSalary.TotalSalary = totalSalary;
      existingSalary.AdvanceSalaryDeduction = advanceSalaryDeduction;
      existingSalary.SalaryAfterAdvance = salaryAfterAdvance;
      existingSalary.LeaveDeduction = leaveDeduction;
      // existingSalary.SalaryPaid = salaryPaid;
      existingSalary.PendingSalary = salaryPaid;
      existingSalary.SalaryPaid = pendingSalary;
      // existingSalary.PendingSalary = pendingSalary;
      existingSalary.LeaveAdjustment = leaveAdjustment;
      existingSalary.LeaveBalance = LeaveBalance;
      existingSalary.LeaveTaken = LeaveTaken;
      existingSalary.AdvanceSalaryGiven = AdvanceSalaryGiven;

      await existingSalary.save();

      res.status(200).json({
        message: "Employee Salary updated successfully",
        data: existingSalary,
      });
    } else {
      return res.status(200).json({
        success: false,
        message: `No salary record found for EmployeeID ${EmployeeID} and Month ${Month}.`,
      });
    }
    // else {
    //   const newSalary = await Salary.create({
    //     EmployeeID,
    //     Month,
    //     TotalSalary: totalSalary,
    //     AdvanceSalaryDeduction: advanceSalaryDeduction,
    //     SalaryAfterAdvance: salaryAfterAdvance,
    //     LeaveDeduction: leaveDeduction,
    //     SalaryPaid: salaryPaid,
    //     PendingSalary: pendingSalary,
    //     LeaveAdjustment: leaveAdjustment,
    //   });

    //   res.status(201).json({
    //     message: "Employee Salary created successfully",
    //     data: newSalary,
    //   });
    // }
  } catch (error) {
    console.error("Error updating salary:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAllSalariesByEmployeeId = async (req, res) => {
  const { EmployeeID } = req.params;

  try {
    const salaries = await Salary.findAll({
      where: { EmployeeID },
      attributes: [
        "SalaryID",
        "EmployeeID",
        "Month",
        "TotalSalary",
        "AdvanceSalaryDeduction",
        "SalaryAfterAdvance",
        "LeaveDeduction",
        "SalaryPaid",
        "PendingSalary",
        "LeaveAdjustment",
        "AdvanceSalaryGiven",
        "LeaveBalance",
        "LeaveTaken",
      ],
      include: [
        {
          model: Employee,
          attributes: ["EmployeeID", "EmployeeName"],
        },
      ],
    });

    if (!salaries.length) {
      return res.status(404).json({
        message: `No salary records found for EmployeeID ${EmployeeID}.`,
      });
    }

    res.status(200).json({
      message: "Salary records fetched successfully.",
      data: salaries,
    });
  } catch (error) {
    console.error("Error fetching salaries by EmployeeID:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getEmployeeMonthlySalaryReport = async (req, res) => {
  const { month } = req.body;

  const user = req.user.role;

  try {
    if (!month) {
      return res.status(400).json({
        message: "Month (in the format YYYY-MM) is required.",
      });
    }

    const startDate = new Date(`${month}-01T00:00:00.000Z`);

    const endDate = new Date(startDate);
    endDate.setMonth(startDate.getMonth() + 1);

    let whereUser;

    if (user !== "Admin") {
      whereUser = { createdBy: req.user.id };
    } else {
      whereUser = {};
    }

    const employeeMonthlySalaryData = await Salary.findAll({
      where: {
        Month: {
          [Op.gte]: startDate,
          [Op.lt]: endDate,
        },

        ...whereUser,
      },
      include: [
        {
          model: Employee,
          attributes: [
            "EmployeeID",
            "EmployeeName",
            "role",
            "BasicSalary",
            "Allowances",
            "Deductions",
            "DateOfJoining",
          ],
        },
      ],
    });

    if (employeeMonthlySalaryData.length === 0) {
      return res.status(200).json({
        success: false,
        role: user,
        id: req.user.id,
        message:
          "No employee monthly salary data found for the selected month.",
      });
    }

    const formattedData = employeeMonthlySalaryData.map((salary) => ({
      EmployeeID: salary.Employee.EmployeeID,
      EmployeeName: salary.Employee.EmployeeName,
      role: salary.Employee.role,
      Month: salary.Month.toLocaleString("default", {
        month: "long",
        year: "numeric",
      }),
      BasicSalary: salary.Employee.BasicSalary,
      Allowances: salary.Employee.Allowances,
      Deductions: salary.Employee.Deductions,
      AdvanceSalaryGiven: salary.AdvanceSalaryGiven || 0,
      TotalSalary: salary.TotalSalary,
      // SalaryPaid: salary.SalaryPaid,
      PendingSalary: salary.SalaryPaid,
      SalaryPaid: salary.PendingSalary,
      // PendingSalary: salary.PendingSalary,
      LeaveTaken: salary.LeaveTaken,
      LeaveBalance: salary.LeaveBalance,
      LeaveAdjustment: salary.LeaveAdjustment,
    }));

    return res.status(200).json({
      message: "Employee Monthly Salary Report fetched successfully.",
      data: formattedData,
      total: employeeMonthlySalaryData.length,
      role: user,
    });
  } catch (error) {
    console.error("Error fetching employee monthly salary data:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateAdvanceSalaryGiven = async (req, res) => {
  const { SalaryID, newAdvance } = req.body;
  const newAdvParsed = parseFloat(newAdvance);

  try {
    // Check if both SalaryID and newAdvance are provided
    if (!SalaryID || !newAdvance) {
      return res
        .status(400)
        .json({ message: "SalaryID and newAdvance are required" });
    }

    // Fetch the MonthlySalary record using SalaryID
    const salaryRecord = await Salary.findOne({ where: { SalaryID } });

    // Check if the record exists
    if (!salaryRecord) {
      return res.status(404).json({ message: "Salary record not found" });
    }

    // Fetch the employee details using the EmployeeID from the salary record
    const employee = await Employee.findOne({
      where: { EmployeeID: salaryRecord.EmployeeID },
    });

    // Check if the employee record exists
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    // Add the new advance salary to the existing AdvanceSalaryGiven field
    salaryRecord.AdvanceSalaryGiven =
      (salaryRecord.AdvanceSalaryGiven || 0) + newAdvParsed;

    // Recalculate the values
    const totalSalary =
      employee.BasicSalary + employee.Allowances - employee.Deductions;
    const advanceSalaryDeduction = salaryRecord.AdvanceSalaryGiven || 0;
    const salaryAfterAdvance = totalSalary - advanceSalaryDeduction;
    const leaveDeduction =
      salaryRecord.LeaveTaken * (employee.BasicSalary / 30);
    const salaryPaid = salaryAfterAdvance - leaveDeduction;
    const pendingSalary = totalSalary - salaryPaid - leaveDeduction;
    const leaveAdjustment =
      salaryRecord.LeaveTaken * (employee.BasicSalary / 30);

    // Update the recalculated values in the salary record
    salaryRecord.TotalSalary = totalSalary;
    salaryRecord.AdvanceSalaryDeduction = advanceSalaryDeduction;
    salaryRecord.SalaryAfterAdvance = salaryAfterAdvance;
    salaryRecord.LeaveDeduction = leaveDeduction;
    // salaryRecord.SalaryPaid = salaryPaid;
    salaryRecord.PendingSalary = salaryPaid;
    salaryRecord.SalaryPaid = pendingSalary;
    // salaryRecord.PendingSalary = pendingSalary;
    salaryRecord.LeaveAdjustment = leaveAdjustment;

    // Save the updated record
    await salaryRecord.save();

    // Send a success response
    return res.status(200).json({
      message:
        "Advance Salary Given updated and values recalculated successfully",
      updatedSalary: salaryRecord,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// export const updateAdvanceSalaryGiven = async (req, res) => {
//   const { SalaryID, newAdvance } = req.body;

//   const newAdvParsed = parseFloat(newAdvance);

//   try {
//     // Check if both SalaryID and newAdvance are provided
//     if (!SalaryID || !newAdvance) {
//       return res.status(400).json({ message: "SalaryID and newAdvance are required" });
//     }

//     // Fetch the MonthlySalary record using SalaryID
//     const salaryRecord = await Salary.findOne({ where: { SalaryID } });

//     // Check if the record exists
//     if (!salaryRecord) {
//       return res.status(404).json({ message: "Salary record not found" });
//     }

//     // Update the AdvanceSalaryGiven field
//     salaryRecord.AdvanceSalaryGiven = (salaryRecord.AdvanceSalaryGiven || 0) + newAdvParsed;

//     // Save the updated record
//     await salaryRecord.save();

//     // Send a success response
//     return res.status(200).json({
//       message: "Advance Salary Given updated successfully",
//       updatedSalary: salaryRecord,
//     });
//   } catch (error) {
//     console.error(error);
//     return res.status(500).json({ message: "Internal Server Error" });
//   }
// };
