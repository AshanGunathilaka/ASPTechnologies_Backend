import Invoice from "../../models/admin/Invoice.js";
import Bill from "../../models/admin/Bill.js";

// Helper: date range
const dayStart = (d) => new Date(new Date(d).setHours(0, 0, 0, 0));
const dayEnd = (d) => new Date(new Date(d).setHours(23, 59, 59, 999));

// Aggregate purchased from invoices
const purchasedAgg = (adminId, match) => [
  { $match: { admin: adminId, ...(match || {}) } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$items.description",
      purchasedQty: { $sum: "$items.quantity" },
    },
  },
  { $project: { _id: 0, item: "$_id", purchasedQty: 1 } },
];

// Aggregate sold from bills
const soldAgg = (adminId, match) => [
  { $match: { admin: adminId, ...(match || {}) } },
  { $unwind: "$items" },
  {
    $group: { _id: "$items.description", soldQty: { $sum: "$items.quantity" } },
  },
  { $project: { _id: 0, item: "$_id", soldQty: 1 } },
];

// Merge purchased and sold arrays keyed by item
const mergeRows = (purchased, sold) => {
  const map = new Map();
  for (const p of purchased) {
    const row = map.get(p.item) || {
      item: p.item,
      purchasedQty: 0,
      soldQty: 0,
    };
    row.purchasedQty += p.purchasedQty || 0;
    map.set(p.item, row);
  }
  for (const s of sold) {
    const row = map.get(s.item) || {
      item: s.item,
      purchasedQty: 0,
      soldQty: 0,
    };
    row.soldQty += s.soldQty || 0;
    map.set(s.item, row);
  }
  return Array.from(map.values()).map((r) => ({
    ...r,
    remaining: (r.purchasedQty || 0) - (r.soldQty || 0),
  }));
};

// GET /api/stocks/summary?from=&to=
export const getStockSummary = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to } = req.query;
    const invMatch = {};
    const billMatch = {};
    if (from || to) {
      const range = {};
      if (from) range.$gte = dayStart(from);
      if (to) range.$lte = dayEnd(to);
      invMatch.date = range;
      billMatch.date = range;
    }
    const [purchased, sold] = await Promise.all([
      Invoice.aggregate(purchasedAgg(adminId, invMatch)),
      Bill.aggregate(soldAgg(adminId, billMatch)),
    ]);
    return res.json(mergeRows(purchased, sold));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// GET /api/stocks/daily?date=YYYY-MM-DD
export const getDailyStock = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: "date is required" });
    const start = dayStart(date);
    const end = dayEnd(date);
    const [purchased, sold] = await Promise.all([
      Invoice.aggregate(
        purchasedAgg(adminId, { date: { $gte: start, $lte: end } })
      ),
      Bill.aggregate(soldAgg(adminId, { date: { $gte: start, $lte: end } })),
    ]);
    return res.json(mergeRows(purchased, sold));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// GET /api/stocks/monthly?year=YYYY&month=1-12
export const getMonthlyStock = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { year, month } = req.query;
    if (!year || !month)
      return res.status(400).json({ message: "year and month are required" });
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59, 999);
    const [purchased, sold] = await Promise.all([
      Invoice.aggregate(
        purchasedAgg(adminId, { date: { $gte: start, $lte: end } })
      ),
      Bill.aggregate(soldAgg(adminId, { date: { $gte: start, $lte: end } })),
    ]);
    return res.json(mergeRows(purchased, sold));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
