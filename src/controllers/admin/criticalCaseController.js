import CriticalCase from "../../models/admin/CriticalCase.js";

// ✅ Create critical case
export const createCriticalCase = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shops, bills, description, severity, remarks } = req.body;

    if (!shops?.length || !bills?.length || !description) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const criticalCase = await CriticalCase.create({
      admin: adminId,
      shops,
      bills,
      description,
      severity,
      remarks,
    });

    res.status(201).json(criticalCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get all critical cases
export const getAllCriticalCases = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const cases = await CriticalCase.find({ admin: adminId })
      .populate("shops", "name address area district")
      .populate("bills", "number grandTotal date")
      .sort({ createdAt: -1 });
    res.json(cases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get single critical case
export const getCriticalCaseById = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const criticalCase = await CriticalCase.findOne({
      _id: req.params.id,
      admin: adminId,
    })
      .populate("shops", "name address area district")
      .populate("bills", "number grandTotal date");

    if (!criticalCase)
      return res.status(404).json({ message: "Critical case not found" });

    res.json(criticalCase);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Update critical case
export const updateCriticalCase = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shops, bills, description, severity, status, remarks } = req.body;

    const criticalCase = await CriticalCase.findOne({
      _id: req.params.id,
      admin: adminId,
    });
    if (!criticalCase)
      return res.status(404).json({ message: "Critical case not found" });

    criticalCase.shops = shops || criticalCase.shops;
    criticalCase.bills = bills || criticalCase.bills;
    criticalCase.description = description || criticalCase.description;
    criticalCase.severity = severity || criticalCase.severity;
    criticalCase.status = status || criticalCase.status;
    criticalCase.remarks = remarks || criticalCase.remarks;

    await criticalCase.save();

    res.json({ message: "Critical case updated successfully", criticalCase });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Delete critical case
export const deleteCriticalCase = async (req, res) => {
  try {
    const adminId = req.admin._id;

    const criticalCase = await CriticalCase.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });
    if (!criticalCase)
      return res.status(404).json({ message: "Critical case not found" });

    res.json({ message: "Critical case deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
