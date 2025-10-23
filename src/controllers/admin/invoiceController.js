import Invoice from "../../models/admin/Invoice.js";
import Payment from "../../models/admin/Payment.js";
import Supplier from "../../models/admin/Supplier.js";

// helper to compute totals
const computeTotals = (invoice) => {
  let sub = 0;
  invoice.items = invoice.items || [];
  invoice.items.forEach((item) => {
    const amount = Number(item.quantity || 0) * Number(item.unitPrice || 0);
    item.amount = amount;
    sub += amount;
  });
  invoice.subTotal = sub;
  invoice.grandTotal =
    Number(invoice.subTotal || 0) - Number(invoice.discount || 0);
};

// Create invoice for supplier (supplier must belong to same admin)
export const createInvoice = async (req, res) => {
  try {
    const supplierId = req.params.supplierId;
    const supplier = await Supplier.findOne({
      _id: supplierId,
      admin: req.admin._id,
    });
    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });

    // Enforce unique invoice number per supplier for this admin
    const number = (req.body.number || "").trim();
    if (!number) {
      return res.status(400).json({ message: "Invoice number is required" });
    }
    const duplicate = await Supplier.model("Invoice").findOne({
      admin: req.admin._id,
      supplier: supplierId,
      number,
    });
    if (duplicate) {
      return res
        .status(400)
        .json({ message: "Invoice number already exists for this supplier" });
    }

    const data = {
      ...req.body,
      number,
      admin: req.admin._id,
      supplier: supplierId,
    };
    computeTotals(data);
    const invoice = await Invoice.create(data);
    res.status(201).json(invoice);
  } catch (err) {
    // Handle unique index errors gracefully
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "Invoice number already exists for this supplier" });
    }
    res.status(500).json({ message: err.message });
  }
};

// Get all invoices for logged-in admin (optionally filter by supplier)
export const getInvoices = async (req, res) => {
  try {
    const filter = { admin: req.admin._id };
    if (req.params.supplierId) filter.supplier = req.params.supplierId;
    const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get one invoice (owner only)
export const getInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update invoice
export const updateInvoice = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.number !== undefined) {
      data.number = String(data.number || "").trim();
      if (!data.number) {
        return res.status(400).json({ message: "Invoice number is required" });
      }
      // Enforce uniqueness excluding the current invoice
      const exists = await Invoice.findOne({
        _id: { $ne: req.params.id },
        admin: req.admin._id,
        supplier: req.body.supplier || undefined, // if supplier is changing; otherwise filter later
        number: data.number,
      });
      if (exists) {
        return res
          .status(400)
          .json({ message: "Invoice number already exists for this supplier" });
      }
    }
    computeTotals(data);
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, admin: req.admin._id },
      data,
      { new: true }
    );
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (err) {
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "Invoice number already exists for this supplier" });
    }
    res.status(500).json({ message: err.message });
  }
};

// Delete invoice
export const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    // Cascade delete: remove all payments linked to this invoice
    await Payment.deleteMany({ invoiceId: invoice._id });
    res.json({ message: "Invoice and related payments deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
