// models/shopModel.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const shopSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    }, // owner admin
    name: { type: String, required: true },
    ownerName: { type: String },
    nic: { type: String },
    address: { type: String },
    district: { type: String },
    area: { type: String },
    email: { type: String },
    phone: { type: String },
    additionalPhone: { type: String },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    notes: { type: String },
    // Logo fields
    logoUrl: { type: String },
    logoPublicId: { type: String },
    // Optional nested object for flexibility with consumers expecting logo.url
    logo: {
      url: { type: String },
      publicId: { type: String },
    },
  },
  { timestamps: true }
);

// hash password before save if modified
shopSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// helper method to compare password (for shop owner login later)
shopSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const Shop = mongoose.model("Shop", shopSchema);
export default Shop;
