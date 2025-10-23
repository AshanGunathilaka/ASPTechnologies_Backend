import Bill from "../../models/admin/Bill.js";
import BillPayment from "../../models/admin/BillPayment.js";
import Invoice from "../../models/admin/Invoice.js";
import Payment from "../../models/admin/Payment.js";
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

export const getOverview = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { from, to } = req.query;

    const billMatch = { admin: adminId, ...dateMatch(from, to) };
    const invoiceMatch = { admin: adminId, ...dateMatch(from, to) };
    const incomeMatch = { admin: adminId, ...dateMatch(from, to) };
    const expenseMatch = { admin: adminId, ...dateMatch(from, to) };

    // KPIs
    const [
      billAgg,
      billPayAgg,
      invoiceAgg,
      supplierPayAgg,
      incomeAgg,
      expenseAgg,
    ] = await Promise.all([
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
        { $match: { ...dateMatch(from, to) } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Invoice.aggregate([
        { $match: invoiceMatch },
        {
          $group: {
            _id: null,
            total: { $sum: "$grandTotal" },
            count: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { ...dateMatch(from, to) } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Income.aggregate([
        { $match: incomeMatch },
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
      ]),
      Expense.aggregate([
        { $match: expenseMatch },
        { $unwind: "$entries" },
        { $group: { _id: null, total: { $sum: "$entries.amount" } } },
      ]),
    ]);

    const salesTotal = billAgg?.[0]?.total || 0;
    const salesCount = billAgg?.[0]?.count || 0;
    const salesPaid = billPayAgg?.[0]?.total || 0;
    const salesOutstanding = Math.max(0, salesTotal - salesPaid);

    const purchasesTotal = invoiceAgg?.[0]?.total || 0;
    const purchasesCount = invoiceAgg?.[0]?.count || 0;
    const supplierPaid = supplierPayAgg?.[0]?.total || 0;
    const purchasesOutstanding = Math.max(0, purchasesTotal - supplierPaid);

    const additionalIncomeRevenue = incomeAgg?.[0]?.revenue || 0;
    const additionalIncomeProfit = incomeAgg?.[0]?.profit || 0;
    const expensesTotal = expenseAgg?.[0]?.total || 0;

    // Today quick stats
    const today = new Date();
    const tMatch = { admin: adminId, ...dateMatch(today, today) };
    const [
      todayBills,
      todayBillPays,
      todayInvoices,
      todaySupplierPays,
      todayIncome,
      todayExpense,
    ] = await Promise.all([
      Bill.aggregate([
        { $match: tMatch },
        {
          $group: {
            _id: null,
            total: { $sum: "$grandTotal" },
            count: { $sum: 1 },
          },
        },
      ]),
      BillPayment.aggregate([
        { $match: { ...dateMatch(today, today) } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Invoice.aggregate([
        { $match: tMatch },
        {
          $group: {
            _id: null,
            total: { $sum: "$grandTotal" },
            count: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { ...dateMatch(today, today) } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Income.aggregate([
        { $match: tMatch },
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
      ]),
      Expense.aggregate([
        { $match: tMatch },
        { $unwind: "$entries" },
        { $group: { _id: null, total: { $sum: "$entries.amount" } } },
      ]),
    ]);

    // Top items (sold)
    const topItems = await Bill.aggregate([
      { $match: billMatch },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.description",
          soldQty: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.amount" },
        },
      },
      { $sort: { soldQty: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, item: "$_id", soldQty: 1, revenue: 1 } },
    ]);

    // Repairs, critical cases status counts
    const [repairsByStatus, criticalByStatus] = await Promise.all([
      Repair.aggregate([
        { $match: { admin: adminId, ...dateMatch(from, to) } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      CriticalCase.aggregate([
        { $match: { admin: adminId, ...dateMatch(from, to) } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    // Recent activity (last 5 events by date across collections)
    const [recentBills, recentBillPays, recentInvoices, recentSupplierPays] =
      await Promise.all([
        Bill.find({ admin: adminId })
          .sort({ date: -1 })
          .limit(5)
          .select("date number grandTotal"),
        BillPayment.find().sort({ date: -1 }).limit(5).select("date amount"),
        Invoice.find({ admin: adminId })
          .sort({ date: -1 })
          .limit(5)
          .select("date number grandTotal"),
        Payment.find().sort({ date: -1 }).limit(5).select("date amount"),
      ]);

    const recent = [
      ...recentBills.map((b) => ({
        type: "Bill",
        date: b.date,
        detail: `#${b.number}`,
        amount: b.grandTotal,
      })),
      ...recentBillPays.map((p) => ({
        type: "Bill Payment",
        date: p.date,
        amount: p.amount,
      })),
      ...recentInvoices.map((i) => ({
        type: "Invoice",
        date: i.date,
        detail: `#${i.number}`,
        amount: i.grandTotal,
      })),
      ...recentSupplierPays.map((p) => ({
        type: "Supplier Payment",
        date: p.date,
        amount: p.amount,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    res.json({
      period: { from, to },
      kpis: {
        sales: {
          total: salesTotal,
          count: salesCount,
          paid: salesPaid,
          outstanding: salesOutstanding,
        },
        purchases: {
          total: purchasesTotal,
          count: purchasesCount,
          paid: supplierPaid,
          outstanding: purchasesOutstanding,
        },
        income: {
          revenue: additionalIncomeRevenue,
          profit: additionalIncomeProfit,
        },
        expenses: { total: expensesTotal },
        net:
          salesPaid + additionalIncomeRevenue - (supplierPaid + expensesTotal),
      },
      today: {
        sales: {
          total: todayBills?.[0]?.total || 0,
          count: todayBills?.[0]?.count || 0,
          paid: todayBillPays?.[0]?.total || 0,
        },
        purchases: {
          total: todayInvoices?.[0]?.total || 0,
          count: todayInvoices?.[0]?.count || 0,
          paid: todaySupplierPays?.[0]?.total || 0,
        },
        income: {
          revenue: todayIncome?.[0]?.revenue || 0,
          profit: todayIncome?.[0]?.profit || 0,
        },
        expenses: { total: todayExpense?.[0]?.total || 0 },
      },
      topItems,
      repairsByStatus: repairsByStatus.reduce(
        (acc, r) => ({ ...acc, [r._id || "Unknown"]: r.count }),
        {}
      ),
      criticalByStatus: criticalByStatus.reduce(
        (acc, r) => ({ ...acc, [r._id || "Unknown"]: r.count }),
        {}
      ),
      recent,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
