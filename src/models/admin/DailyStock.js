import mongoose from "mongoose";

const dailyStockSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    items: [
      {
        productName: { type: String, required: true },
        startingQty: { type: Number, required: true },
        soldQty: { type: Number, required: true, default: 0 },
        expectedRemainingQty: { type: Number },
        actualRemainingQty: { type: Number },
        matchStatus: { type: String, enum: ["Matched", "Mismatched"], default: "Matched" },
      },
    ],
    note: { type: String },
  },
  { timestamps: true }
);

// Calculate expectedRemainingQty and match status before saving
dailyStockSchema.pre("save", function (next) {
  this.items = this.items.map((item) => {
    const expected = item.startingQty - item.soldQty;
    const match =
      item.actualRemainingQty !== undefined
        ? expected === item.actualRemainingQty
          ? "Matched"
          : "Mismatched"
        : "Matched";

    return {
      ...item,
      expectedRemainingQty: expected,
      matchStatus: match,
    };
  });
  next();
});

export default mongoose.model("DailyStock", dailyStockSchema);
