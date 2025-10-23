import mongoose from "mongoose";

const repairSchema = new mongoose.Schema(
  {
    jobSheetNumber: {
      type: String,
      required: true,
      unique: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    phoneModel: {
      type: String,
      required: true,
    },
    imei: {
      type: String,
      required: true,
    },
    reportedFaulty: {
      type: String,
      required: true,
    },
    warrantyCard: {
      type: Boolean,
      default: false,
    },
    warrantyDate: {
      type: Date,
    },
    receivedItems: {
      unit: { type: Boolean, default: false },
      batteryCover: { type: Boolean, default: false },
      battery: { type: Boolean, default: false },
      charger: { type: Boolean, default: false },
    },
    damageDetails: {
      physicalDamage: { type: Boolean, default: false },
      liquidDamage: { type: Boolean, default: false },
      lcdBroken: { type: Boolean, default: false },
      dropDamage: { type: Boolean, default: false },
    },
    customerName: {
      type: String,
      required: true,
    },
    customerNumber: {
      type: String,
      required: true,
    },
    additionalNote: {
      type: String,
    },
    status: {
      type: String,
      enum: ["Received", "Sent", "Completed", "Delivered"],
      default: "Received",
    },
  },
  { timestamps: true }
);

// Indexes to speed up lookups and searching
repairSchema.index({ imei: 1 });
repairSchema.index({ admin: 1, createdAt: -1 });
repairSchema.index({ shop: 1, createdAt: -1 });

export default mongoose.model("Repair", repairSchema);
