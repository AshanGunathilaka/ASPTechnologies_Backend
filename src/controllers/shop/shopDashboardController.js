import Bill from "../../models/admin/Bill.js";
import BillPayment from "../../models/admin/BillPayment.js";
import Repair from "../../models/shop/Repair.js";
import Order from "../../models/shop/Order.js";
import Warning from "../../models/admin/Warning.js";

const startOfDay = (d) => new Date(new Date(d).setHours(0, 0, 0, 0));
const endOfDay = (d) => new Date(new Date(d).setHours(23, 59, 59, 999));

const dateMatch = (from, to) => {
  if (!from && !to) return {};
  const range = {};
  if (from) range.$gte = startOfDay(from);
  if (to) range.$lte = endOfDay(to);
  return { date: range };
};

const dateMatchField = (field, from, to) => {
  if (!from && !to) return {};
  const range = {};
  if (from) range.$gte = startOfDay(from);
  if (to) range.$lte = endOfDay(to);
  return { [field]: range };
};

// GET /api/shop/dashboard/overview
export const getShopOverview = async (req, res) => {
  try {
    const shopId = req.shop._id;
    const { from, to } = req.query;

    const billMatch = { shop: shopId, ...dateMatch(from, to) };
    const billPayMatch = { shop: shopId, ...dateMatch(from, to) };

    // Core KPIs for a shop: purchases (bills from admin), payments made, outstanding
    const [billAgg, billPayAgg, billsTodayAgg, billPaysTodayAgg] =
      await Promise.all([
        Bill.aggregate([
          { $match: billMatch },
          {
            $group: {
              _id: null,
              total: { $sum: "$grandTotal" },
              count: { $sum: 1 },
            },
          },
        ]),
        BillPayment.aggregate([
          { $match: billPayMatch },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        // Today
        Bill.aggregate([
          { $match: { shop: shopId, ...dateMatch(new Date(), new Date()) } },
          {
            $group: {
              _id: null,
              total: { $sum: "$grandTotal" },
              count: { $sum: 1 },
            },
          },
        ]),
        BillPayment.aggregate([
          { $match: { shop: shopId, ...dateMatch(new Date(), new Date()) } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
      ]);

    const purchasesTotal = billAgg?.[0]?.total || 0;
    const purchasesCount = billAgg?.[0]?.count || 0;
    const paidTotal = billPayAgg?.[0]?.total || 0;
    const outstanding = Math.max(0, purchasesTotal - paidTotal);

    const todayPurchasesTotal = billsTodayAgg?.[0]?.total || 0;
    const todayPurchasesCount = billsTodayAgg?.[0]?.count || 0;
    const todayPaid = billPaysTodayAgg?.[0]?.total || 0;

    // Orders status summary and recent
    const [ordersByStatus, recentOrders] = await Promise.all([
      Order.aggregate([
        { $match: { shop: shopId, ...dateMatchField("createdAt", from, to) } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Order.find({ shop: shopId })
        .populate("item", "name")
        .populate("offer", "title")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Repairs summary and recent
    const [repairsByStatus, recentRepairs] = await Promise.all([
      Repair.aggregate([
        { $match: { shop: shopId, ...dateMatchField("createdAt", from, to) } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Repair.find({ shop: shopId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("jobSheetNumber phoneModel status createdAt")
        .lean(),
    ]);

    // Warnings count and recent
    const [warningsCount, recentWarnings] = await Promise.all([
      Warning.countDocuments({ shop: shopId }),
      Warning.find({ shop: shopId })
        .sort({ createdAt: -1 })
        .limit(3)
        .select("title createdAt")
        .lean(),
    ]);

    // Recent financial activity (bills and payments)
    const [recentBills, recentPayments] = await Promise.all([
      Bill.find({ shop: shopId })
        .sort({ date: -1 })
        .limit(5)
        .select("date number grandTotal")
        .lean(),
      BillPayment.find({ shop: shopId })
        .sort({ date: -1 })
        .limit(5)
        .select("date amount method")
        .lean(),
    ]);

    const recentFinance = [
      ...recentBills.map((b) => ({
        type: "Bill",
        date: b.date,
        detail: `#${b.number}`,
        amount: b.grandTotal,
      })),
      ...recentPayments.map((p) => ({
        type: "Payment",
        date: p.date,
        amount: p.amount,
        detail: p.method,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    res.json({
      period: { from, to },
      kpis: {
        purchases: {
          total: purchasesTotal,
          count: purchasesCount,
          paid: paidTotal,
          outstanding,
        },
        today: {
          purchases: {
            total: todayPurchasesTotal,
            count: todayPurchasesCount,
            paid: todayPaid,
          },
        },
        warnings: { count: warningsCount },
      },
      ordersByStatus: ordersByStatus.reduce(
        (acc, r) => ({ ...acc, [r._id || "unknown"]: r.count }),
        {}
      ),
      repairsByStatus: repairsByStatus.reduce(
        (acc, r) => ({ ...acc, [r._id || "unknown"]: r.count }),
        {}
      ),
      recent: {
        finance: recentFinance,
        orders: recentOrders.map((o) => ({
          id: o._id,
          type: o.type,
          ref: o.type === "item" ? o.item?.name : o.offer?.title,
          quantity: o.quantity,
          status: o.status,
          createdAt: o.createdAt,
        })),
        repairs: recentRepairs,
        warnings: recentWarnings,
      },
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
