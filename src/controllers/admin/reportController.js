import Invoice from "../../models/admin/Invoice.js";
import Payment from "../../models/admin/Payment.js";
import Bill from "../../models/admin/Bill.js";
import BillPayment from "../../models/admin/BillPayment.js";
import Income from "../../models/admin/Income.js";
import Expense from "../../models/admin/Expense.js";
import Repair from "../../models/shop/Repair.js";
import CriticalCase from "../../models/admin/CriticalCase.js";

const startOfDay = (d) => new Date(new Date(d).setHours(0, 0, 0, 0));
const endOfDay = (d) => new Date(new Date(d).setHours(23, 59, 59, 999));

const dateMatch = (from, to) => {
  if (!from && !to) return {};
  const range = {};
  if (from) range.$gte = startOfDay(from);
  if (to) range.$lte = endOfDay(to);
  return { date: range };
};

export const getSummaryReport = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to } = req.query;
    const billMatch = { admin: adminId, ...dateMatch(from, to) };
    const invoiceMatch = { admin: adminId, ...dateMatch(from, to) };
    const billPayMatch = { ...dateMatch(from, to) };
    const supplierPayMatch = { ...dateMatch(from, to) };

    // Sales totals (bills)
    const [billTotals] = await Bill.aggregate([
      { $match: billMatch },
      {
        $group: {
          _id: null,
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
    ]);
    const [billItemsSold] = await Bill.aggregate([
      { $match: billMatch },
      { $unwind: "$items" },
      { $group: { _id: null, qty: { $sum: "$items.quantity" } } },
    ]);
    const [billPayments] = await BillPayment.aggregate([
      { $match: billPayMatch },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    // Purchases totals (invoices)
    const [invoiceTotals] = await Invoice.aggregate([
      { $match: invoiceMatch },
      {
        $group: {
          _id: null,
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
    ]);
    const [supplierPayments] = await Payment.aggregate([
      { $match: supplierPayMatch },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    // Additional income (revenue & profit) and Expenses
    const [incomeTotals] = await Income.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$entries" },
      {
        $group: {
          _id: null,
          revenue: {
            $sum: { $multiply: ["$entries.sellPrice", "$entries.quantity"] },
          },
          profit: { $sum: "$entries.profit" },
        },
      },
    ]);
    const [expenseTotals] = await Expense.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$entries" },
      { $group: { _id: null, total: { $sum: "$entries.amount" } } },
    ]);

    // Repairs by status
    const repairsByStatus = await Repair.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    // Critical cases counts
    const criticalByStatus = await CriticalCase.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const criticalBySeverity = await CriticalCase.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $group: { _id: "$severity", count: { $sum: 1 } } },
    ]);

    const salesTotal = billTotals?.total || 0;
    const paymentsReceived = billPayments?.total || 0;
    const salesOutstanding = Math.max(0, salesTotal - paymentsReceived);
    const purchasesTotal = invoiceTotals?.total || 0;
    const paymentsToSuppliers = supplierPayments?.total || 0;
    const purchasesOutstanding = Math.max(
      0,
      purchasesTotal - paymentsToSuppliers
    );

    return res.json({
      period: { from, to },
      sales: {
        total: salesTotal,
        billsCount: billTotals?.count || 0,
        itemsSold: billItemsSold?.qty || 0,
        paymentsReceived,
        outstanding: salesOutstanding,
      },
      purchases: {
        total: purchasesTotal,
        invoicesCount: invoiceTotals?.count || 0,
        paymentsToSuppliers,
        outstanding: purchasesOutstanding,
      },
      additionalIncome: {
        revenue: incomeTotals?.revenue || 0,
        profit: incomeTotals?.profit || 0,
      },
      expenses: {
        total: expenseTotals?.total || 0,
      },
      repairs: {
        byStatus: repairsByStatus.reduce(
          (acc, r) => ({ ...acc, [r._id || "Unknown"]: r.count }),
          {}
        ),
      },
      criticalCases: {
        byStatus: criticalByStatus.reduce(
          (acc, r) => ({ ...acc, [r._id || "Unknown"]: r.count }),
          {}
        ),
        bySeverity: criticalBySeverity.reduce(
          (acc, r) => ({ ...acc, [r._id || "Unknown"]: r.count }),
          {}
        ),
      },
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getCashflowReport = async (req, res) => {
  try {
    const { from, to } = req.query;
    const adminId = req.admin._id;
    const dateKey = { $dateToString: { format: "%Y-%m-%d", date: "$date" } };

    const [billPays, supplierPays, incomeRev, expenses] = await Promise.all([
      BillPayment.aggregate([
        { $match: { ...dateMatch(from, to) } },
        { $group: { _id: dateKey, amount: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { ...dateMatch(from, to) } },
        { $group: { _id: dateKey, amount: { $sum: "$amount" } } },
      ]),
      Income.aggregate([
        { $match: { admin: adminId, ...dateMatch(from, to) } },
        { $unwind: "$entries" },
        {
          $group: {
            _id: dateKey,
            amount: {
              $sum: { $multiply: ["$entries.sellPrice", "$entries.quantity"] },
            },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { admin: adminId, ...dateMatch(from, to) } },
        { $unwind: "$entries" },
        { $group: { _id: dateKey, amount: { $sum: "$entries.amount" } } },
      ]),
    ]);

    const map = new Map();
    const add = (arr, key, type) => {
      for (const a of arr) {
        const row = map.get(a._id) || { date: a._id, inflow: 0, outflow: 0 };
        row[type] += a.amount || 0;
        map.set(a._id, row);
      }
    };
    add(billPays, "inflow", "inflow"); // customer bill payments
    add(incomeRev, "inflow", "inflow"); // additional income
    add(supplierPays, "outflow", "outflow"); // supplier payments
    add(expenses, "outflow", "outflow"); // expenses

    const rows = Array.from(map.values())
      .map((r) => ({ ...r, net: (r.inflow || 0) - (r.outflow || 0) }))
      .sort((a, b) => a.date.localeCompare(b.date));
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getTopItemsReport = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to, limit = 10 } = req.query;
    const rows = await Bill.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.description",
          soldQty: { $sum: "$items.quantity" },
        },
      },
      { $sort: { soldQty: -1 } },
      { $limit: Number(limit) },
      { $project: { _id: 0, item: "$_id", soldQty: 1 } },
    ]);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// Profit by Item (for a date range), revenue is after discount apportioned by line share
export const getProfitByItemReport = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to } = req.query;

    // 1) Revenue after discount per item: distribute bill discount proportionally by line amounts
    const itemRevenueRows = await Bill.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      {
        $project: {
          items: 1,
          subTotal: { $ifNull: ["$subTotal", 0] },
          grandTotal: { $ifNull: ["$grandTotal", 0] },
        },
      },
      { $unwind: "$items" },
      {
        $addFields: {
          lineAmount: {
            $multiply: [
              "$items.quantity",
              { $ifNull: ["$items.unitPrice", 0] },
            ],
          },
        },
      },
      {
        $group: {
          _id: "$_id",
          lines: {
            $push: {
              description: "$items.description",
              qty: "$items.quantity",
              lineAmount: "$lineAmount",
            },
          },
          subTotal: { $first: "$subTotal" },
          grandTotal: { $first: "$grandTotal" },
        },
      },
      {
        $project: {
          subTotal: 1,
          grandTotal: 1,
          lines: 1,
          ratio: {
            $cond: [
              { $gt: ["$subTotal", 0] },
              { $divide: ["$grandTotal", "$subTotal"] },
              1,
            ],
          },
        },
      },
      { $unwind: "$lines" },
      {
        $project: {
          description: "$lines.description",
          qty: "$lines.qty",
          revenue: { $multiply: ["$lines.lineAmount", "$ratio"] },
        },
      },
      {
        $group: {
          _id: "$description",
          soldQty: { $sum: "$qty" },
          revenue: { $sum: "$revenue" },
        },
      },
      { $project: { _id: 0, item: "$_id", soldQty: 1, revenue: 1 } },
    ]);

    // 2) Average buy price per item within the same period (fallback to overall avg if missing)
    const buyAvgPeriod = await Invoice.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.description",
          totalCost: {
            $sum: { $multiply: ["$items.unitPrice", "$items.quantity"] },
          },
          totalQty: { $sum: "$items.quantity" },
        },
      },
    ]);
    const buyAvgOverall = await Invoice.aggregate([
      { $match: { admin: adminId } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.description",
          totalCost: {
            $sum: { $multiply: ["$items.unitPrice", "$items.quantity"] },
          },
          totalQty: { $sum: "$items.quantity" },
        },
      },
    ]);

    const buyMapPeriod = new Map(
      buyAvgPeriod.map((r) => [
        r._id || "Unknown",
        r.totalQty ? Number(r.totalCost || 0) / Number(r.totalQty || 0) : 0,
      ])
    );
    const buyMapOverall = new Map(
      buyAvgOverall.map((r) => [
        r._id || "Unknown",
        r.totalQty ? Number(r.totalCost || 0) / Number(r.totalQty || 0) : 0,
      ])
    );

    const rows = itemRevenueRows.map((r) => {
      const avgBuy = buyMapPeriod.get(r.item) ?? buyMapOverall.get(r.item) ?? 0;
      const cost = Number(r.soldQty || 0) * Number(avgBuy || 0);
      const profit = Number(r.revenue || 0) - cost;
      const margin = r.revenue ? profit / Number(r.revenue) : 0;
      return {
        item: r.item || "Unknown",
        soldQty: Number(r.soldQty || 0),
        revenue: Number(r.revenue || 0),
        cost: Number(cost || 0),
        profit,
        margin,
      };
    });

    // Sort by profit desc
    rows.sort((a, b) => b.profit - a.profit);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
// Profit report (monthly): compares sales revenue vs estimated cost using purchase prices
export const getProfitReport = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to } = req.query;

    const monthKey = { $dateToString: { format: "%Y-%m", date: "$date" } };

    // 1) Revenue after discount per month = sum of Bill.grandTotal per month
    const revenueByMonth = await Bill.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $group: { _id: monthKey, revenue: { $sum: "$grandTotal" } } },
    ]);

    // 2) Aggregate sold quantities from Bills by month and description
    const soldByMonthItem = await Bill.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$items" },
      {
        $group: {
          _id: { month: monthKey, description: "$items.description" },
          soldQty: { $sum: "$items.quantity" },
        },
      },
    ]);

    // 2) Average buy price per item by month (from Invoices)
    const monthlyBuyAvg = await Invoice.aggregate([
      { $match: { admin: adminId, ...dateMatch(from, to) } },
      { $unwind: "$items" },
      {
        $group: {
          _id: { month: monthKey, description: "$items.description" },
          totalCost: {
            $sum: { $multiply: ["$items.unitPrice", "$items.quantity"] },
          },
          totalQty: { $sum: "$items.quantity" },
        },
      },
    ]);

    // 3) Overall fallback average buy price per item (all time for this admin)
    const overallBuyAvg = await Invoice.aggregate([
      { $match: { admin: adminId } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.description",
          totalCost: {
            $sum: { $multiply: ["$items.unitPrice", "$items.quantity"] },
          },
          totalQty: { $sum: "$items.quantity" },
        },
      },
    ]);

    // Build lookup maps
    const monthlyBuyMap = new Map(); // key: `${month}|${desc}` -> avgBuyPrice
    for (const r of monthlyBuyAvg) {
      const k = `${r._id.month}|${r._id.description || "Unknown"}`;
      const avg = r.totalQty
        ? Number(r.totalCost || 0) / Number(r.totalQty || 0)
        : 0;
      monthlyBuyMap.set(k, avg);
    }
    const overallBuyMap = new Map(); // key: desc -> avgBuyPrice
    for (const r of overallBuyAvg) {
      const k = r._id || "Unknown";
      const avg = r.totalQty
        ? Number(r.totalCost || 0) / Number(r.totalQty || 0)
        : 0;
      overallBuyMap.set(k, avg);
    }

    // Accumulate cost by month (revenue will be filled from revenueByMonth)
    const monthTotals = new Map(); // month -> { revenue, cost }
    for (const s of soldByMonthItem) {
      const month = s._id.month;
      const desc = s._id.description || "Unknown";
      const soldQty = Number(s.soldQty || 0);
      const avgBuy =
        monthlyBuyMap.get(`${month}|${desc}`) ?? overallBuyMap.get(desc) ?? 0;
      const cost = soldQty * Number(avgBuy || 0);
      const row = monthTotals.get(month) || { month, revenue: 0, cost: 0 };
      row.cost += cost;
      monthTotals.set(month, row);
    }

    // Fill in revenue from bill grandTotals per month
    for (const r of revenueByMonth) {
      const month = r._id;
      const row = monthTotals.get(month) || { month, revenue: 0, cost: 0 };
      row.revenue = Number(r.revenue || 0);
      monthTotals.set(month, row);
    }

    const rows = Array.from(monthTotals.values())
      .map((r) => {
        const profit = Number(r.revenue || 0) - Number(r.cost || 0);
        const margin = r.revenue ? profit / r.revenue : 0;
        return {
          month: r.month,
          revenue: Number(r.revenue || 0),
          cost: Number(r.cost || 0),
          profit,
          margin,
        };
      })
      .sort((a, b) => a.month.localeCompare(b.month));

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
