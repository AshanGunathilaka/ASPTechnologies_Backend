import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import { protect } from "./middleware/authMiddleware.js";

// Auth (admin)
import authRoutes from "./routes/admin/authRoutes.js";

// Supplier-related (admin)
import supplierRoutes from "./routes/admin/supplierRoutes.js";
import invoiceRoutes from "./routes/admin/invoiceRoutes.js";
import paymentRoutes from "./routes/admin/paymentRoutes.js";

// Shop-related
import shopRoutes from "./routes/shop/shopRoutes.js";
import billRoutes from "./routes/admin/billRoutes.js";
import billPaymentRoutes from "./routes/admin/billPaymentRoutes.js";
import { getBills } from "./controllers/admin/billController.js";

// Other features (admin unless noted)
import itemRoutes from "./routes/admin/itemRoutes.js";
import offerRoutes from "./routes/admin/offerRoutes.js";
import repairRoutes from "./routes/admin/repairRoutes.js";
import dailyStockRoutes from "./routes/admin/dailyStockRoutes.js";
import criticalCaseRoutes from "./routes/admin/criticalCaseRoutes.js";
import expenseRoutes from "./routes/admin/expenseRoutes.js";
import incomeRoutes from "./routes/admin/incomeRoutes.js";
import noteRoutes from "./routes/admin/noteRoutes.js";
import stockRoutes from "./routes/admin/stockRoutes.js";
import reportRoutes from "./routes/admin/reportRoutes.js";
import dashboardRoutes from "./routes/admin/dashboardRoutes.js";
import shopPublicRoutes from "./routes/shop/shopPublicRoutes.js";
import ticketRoutes from "./routes/shop/ticketRoutes.js";
import warningRoutes from "./routes/admin/warningRoutes.js";
import orderRoutes from "./routes/shop/orderRoutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

/* ---------------------- AUTH ---------------------- */
app.use("/api/admin", authRoutes);

/* ------------------- SUPPLIERS FLOW ------------------- */
// Supplier CRUD
app.use("/api/suppliers", protect, supplierRoutes);

// Supplier invoices (nested)
app.use("/api/suppliers/:supplierId/invoices", protect, invoiceRoutes);

// Supplier payments (nested under invoice)
app.use(
  "/api/suppliers/:supplierId/invoices/:invoiceId/payments",
  protect,
  paymentRoutes
);

/* ---------------------- SHOPS FLOW ---------------------- */
// Shop CRUD
app.use("/api/shops", protect, shopRoutes);

// Bills nested under a shop
app.use("/api/shops/:shopId/bills", protect, billRoutes);

// Bill payments nested under a bill
app.use(
  "/api/shops/:shopId/bills/:billId/payments",
  protect,
  billPaymentRoutes
);

// Admin-wide bill listing
app.get("/api/bills", protect, getBills);

/* ---------------------- OTHER ROUTES ---------------------- */
app.use("/api/items", protect, itemRoutes);
app.use("/api/offers", protect, offerRoutes);
app.use("/api/repairs", protect, repairRoutes);
app.use("/api/dailystocks", protect, dailyStockRoutes);
app.use("/api/criticalcases", protect, criticalCaseRoutes);
app.use("/api/expenses", protect, expenseRoutes);
app.use("/api/incomes", protect, incomeRoutes);
app.use("/api/notes", protect, noteRoutes);
app.use("/api/stocks", protect, stockRoutes);
app.use("/api/reports", protect, reportRoutes);
app.use("/api/dashboard", protect, dashboardRoutes);
app.use("/api/shop", shopPublicRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/warnings", warningRoutes);
app.use("/api/orders", orderRoutes);

/* ---------------------- ROOT TEST ---------------------- */
app.get("/", (req, res) => {
  res.send("API is running...");
});

/* ---------------------- HEALTH CHECK ---------------------- */
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

export default app;
