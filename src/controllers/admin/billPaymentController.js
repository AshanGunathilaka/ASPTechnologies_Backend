import BillPayment from "../../models/admin/BillPayment.js";
import Bill from "../../models/admin/Bill.js";

// ✅ Get all payments for a bill
export const getBillPayments = async (req, res) => {
  try {
    const { shopId, billId } = req.params;
    const payments = await BillPayment.find({ shop: shopId, billId }).sort({
      date: -1,
    });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get a single bill payment
export const getBillPayment = async (req, res) => {
  try {
    const payment = await BillPayment.findById(req.params.paymentId);
    if (!payment)
      return res.status(404).json({ message: "Bill payment not found" });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Create a bill payment and reduce bill total
// ✅ Create a bill payment and reduce bill total
export const createBillPayment = async (req, res) => {
  try {
    const { shopId, billId } = req.params;
    const { amount, method, chequeNumber, note, date } = req.body;

    const bill = await Bill.findById(billId);
    if (!bill) return res.status(404).json({ message: "Bill not found" });

    // ✅ Create payment record
    const payment = await BillPayment.create({
      shop: shopId,
      billId,
      amount,
      method,
      chequeNumber,
      note,
      date,
    });

    // ✅ Update bill remaining balance (do NOT mutate grandTotal)
    bill.remaining = Math.max(
      0,
      Number(bill.remaining || 0) - Number(amount || 0)
    );
    if (bill.remaining <= 0) {
      bill.status = "paid";
      bill.remaining = 0;
    } else {
      bill.status = "partially paid";
    }

    await bill.save();

    res.status(201).json(payment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// ✅ Delete a bill payment (optional)
export const deleteBillPayment = async (req, res) => {
  try {
    const { paymentId, billId } = req.params;

    const payment = await BillPayment.findById(paymentId);
    if (!payment)
      return res.status(404).json({ message: "Bill payment not found" });

    // Refund: restore amount back to bill remaining
    const bill = await Bill.findById(billId);
    if (bill) {
      bill.remaining = Math.max(
        0,
        Number(bill.remaining || 0) + Number(payment.amount || 0)
      );
      bill.status = bill.remaining > 0 ? "unpaid" : "paid";
      await bill.save();
    }
    await payment.deleteOne();

    res.json({ message: "Bill payment deleted and bill updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
