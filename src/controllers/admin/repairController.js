import Repair from "../../models/shop/Repair.js";
import Shop from "../../models/shop/Shop.js";

// ✅ Auto-generate job sheet number
const generateJobSheetNumber = async () => {
  const count = await Repair.countDocuments();
  const newNumber = count + 1;
  return `JS${newNumber.toString().padStart(4, "0")}`;
};

// ✅ Create new repair
export const createRepair = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const {
      shop,
      phoneModel,
      imei,
      reportedFaulty,
      warrantyCard,
      warrantyDate,
      receivedItems,
      damageDetails,
      customerName,
      customerNumber,
      additionalNote,
      status,
    } = req.body;

    // ✅ Check if shop exists
    const shopExists = await Shop.findById(shop);
    if (!shopExists) {
      return res.status(400).json({ message: "Invalid shop ID" });
    }

    const jobSheetNumber = await generateJobSheetNumber();

    const repair = await Repair.create({
      jobSheetNumber,
      shop,
      admin: adminId,
      phoneModel,
      imei,
      reportedFaulty,
      warrantyCard,
      warrantyDate,
      receivedItems,
      damageDetails,
      customerName,
      customerNumber,
      additionalNote,
      status,
    });

    res.status(201).json(repair);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get next job sheet number (preview only; not reserved)
export const getNextJobSheetNumber = async (req, res) => {
  try {
    const count = await Repair.countDocuments();
    const next = `JS${(count + 1).toString().padStart(4, "0")}`;
    res.json({ next });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get all repairs for logged-in admin
export const getAllRepairs = async (req, res) => {
  try {
    const adminId = req.admin._id;

    const repairs = await Repair.find({ admin: adminId })
      .populate("shop", "name")
      .sort({ createdAt: -1 });

    res.json(repairs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Search repairs by IMEI (admin only; partial match)
export const searchRepairs = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { imei } = req.query;
    if (!imei || imei.trim().length < 3) {
      return res
        .status(400)
        .json({ message: "Provide imei (min 3 characters)" });
    }
    const docs = await Repair.find({
      admin: adminId,
      imei: { $regex: imei, $options: "i" },
    })
      .populate("shop", "name")
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get single repair by ID (only if created by this admin)
export const getRepairById = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const repair = await Repair.findOne({
      _id: req.params.id,
      admin: adminId,
    }).populate("shop", "name");

    if (!repair) return res.status(404).json({ message: "Repair not found" });
    res.json(repair);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Update repair
export const updateRepair = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const repair = await Repair.findOneAndUpdate(
      { _id: req.params.id, admin: adminId },
      req.body,
      { new: true }
    );

    if (!repair) return res.status(404).json({ message: "Repair not found" });
    res.json(repair);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Delete repair
export const deleteRepair = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const repair = await Repair.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });

    if (!repair) return res.status(404).json({ message: "Repair not found" });
    res.json({ message: "Repair deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
