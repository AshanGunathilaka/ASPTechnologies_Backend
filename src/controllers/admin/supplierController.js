import Supplier from "../../models/admin/Supplier.js";

// Create supplier
export const createSupplier = async (req, res) => {
  try {
    const { name, address, mobile, email, notes } = req.body;
    const supplier = await Supplier.create({
      admin: req.admin._id,
      name,
      address,
      mobile,
      email,
      notes,
    });
    res.status(201).json(supplier);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all suppliers for logged-in admin
export const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({ admin: req.admin._id }).sort({
      createdAt: -1,
    });
    res.json(suppliers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get single supplier (only owner)
export const getSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update supplier
export const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, admin: req.admin._id },
      req.body,
      { new: true }
    );
    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });
    res.json(supplier);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete supplier and optionally cascade invoices in DB (we'll not auto-delete invoices here,
// but you can later implement invoice removal if desired)
export const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndDelete({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });
    res.json({ message: "Supplier deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
