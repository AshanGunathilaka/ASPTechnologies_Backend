import jwt from "jsonwebtoken";
import Shop from "../models/shop/Shop.js";

export const shopProtect = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
    if (!token)
      return res.status(401).json({ message: "Not authorized, token missing" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== "shop")
      return res.status(401).json({ message: "Invalid token" });
    const shop = await Shop.findById(decoded.shopId).select("-password");
    if (!shop) return res.status(401).json({ message: "Not authorized" });
    req.shop = shop;
    next();
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: "Not authorized, token failed" });
  }
};
