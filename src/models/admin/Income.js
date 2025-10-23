import mongoose from "mongoose";

const incomeEntrySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 0 },
    buyPrice: { type: Number, required: true, min: 0 },
    sellPrice: { type: Number, required: true, min: 0 },
    profit: { type: Number, default: 0 }, // computed: (sellPrice - buyPrice) * quantity
    customer: { type: String, trim: true },
    category: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  { timestamps: true }
);

const incomeSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    date: { type: Date, required: true, default: Date.now },
    entries: [incomeEntrySchema],
    noteDay: { type: String, trim: true },
  },
  { timestamps: true }
);

// Pre-save compute profit per entry
incomeSchema.pre("save", function (next) {
  this.entries = (this.entries || []).map((e) => ({
    ...(e.toObject?.() || e),
    profit:
      (Number(e.sellPrice || 0) - Number(e.buyPrice || 0)) *
      Number(e.quantity || 0),
  }));
  next();
});

// Virtual totals
incomeSchema.virtual("totalProfit").get(function () {
  return (this.entries || []).reduce(
    (sum, e) => sum + Number(e.profit || 0),
    0
  );
});
incomeSchema.virtual("totalRevenue").get(function () {
  return (this.entries || []).reduce(
    (sum, e) => sum + Number(e.sellPrice || 0) * Number(e.quantity || 0),
    0
  );
});
incomeSchema.virtual("totalCost").get(function () {
  return (this.entries || []).reduce(
    (sum, e) => sum + Number(e.buyPrice || 0) * Number(e.quantity || 0),
    0
  );
});
incomeSchema.virtual("totalQty").get(function () {
  return (this.entries || []).reduce(
    (sum, e) => sum + Number(e.quantity || 0),
    0
  );
});

incomeSchema.set("toObject", { virtuals: true });
incomeSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Income", incomeSchema);
