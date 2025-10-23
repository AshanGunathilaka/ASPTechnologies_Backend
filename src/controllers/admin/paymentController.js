import Payment from "../../models/admin/Payment.js";
import Invoice from "../../models/admin/Invoice.js";

// ✅ Get all payments for an invoice
export const getPayments = async (req, res) => {
  try {
    const { supplierId, invoiceId } = req.params;
    const payments = await Payment.find({ supplierId, invoiceId }).sort({
      date: -1,
    });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get a single payment
export const getPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) return res.status(404).json({ message: "Payment not found" });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Create a payment and reduce invoice total
export const createPayment = async (req, res) => {
  try {
    const { supplierId, invoiceId } = req.params;
    const { amount, method, chequeNumber, note, date } = req.body;

    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    // ✅ Create payment record
    const payment = await Payment.create({
      supplierId,
      invoiceId,
      amount,
      method,
      chequeNumber,
      note,
      date,
    });

    // ✅ Update invoice balance
    invoice.grandTotal -= amount;
    if (invoice.grandTotal <= 0) {
      invoice.status = "paid";
      invoice.grandTotal = 0;
    } else {
      invoice.status = "partially paid";
    }

    await invoice.save();

    res.status(201).json(payment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// ✅ Delete a payment (optional)
export const deletePayment = async (req, res) => {
  try {
    const { paymentId, invoiceId } = req.params;

    const payment = await Payment.findById(paymentId);
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    // Refund: restore amount back to invoice total
    const invoice = await Invoice.findById(invoiceId);
    if (invoice) {
      invoice.grandTotal += payment.amount;
      invoice.status = "unpaid";
      await invoice.save();
    }

    await payment.deleteOne();

    res.json({ message: "Payment deleted and invoice updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
