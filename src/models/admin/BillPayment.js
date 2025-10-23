import mongoose from "mongoose";

const billPaymentSchema = new mongoose.Schema(
  {
    billId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bill",
      required: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    method: {
      type: String,
      enum: ["cash", "cheque"],
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    chequeNumber: {
      type: String,
    },
    note: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model("BillPayment", billPaymentSchema);
