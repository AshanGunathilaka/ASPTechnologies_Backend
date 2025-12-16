import Bill from "../../models/admin/Bill.js";
import BillPayment from "../../models/admin/BillPayment.js";
import Shop from "../../models/shop/Shop.js";

// Helper: compute totals
const computeTotals = (bill) => {
  let itemsTotal = 0;
  bill.items = bill.items || [];
  bill.items.forEach((item) => {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPrice || 0);
    const amount = qty * price;
    item.amount = amount;
    itemsTotal += amount;
  });

  const discount = Number(bill.discount || 0);
  const subTotal = itemsTotal;
  let grand = subTotal - (isNaN(discount) ? 0 : discount);
  if (grand < 0) grand = 0;

  bill.subTotal = subTotal;
  bill.grandTotal = grand;
  bill.remaining = grand;
};

// ✅ Create bill for a shop (shop must belong to same admin)
export const createBill = async (req, res) => {
  try {
    const shopId = req.params.shopId;
    const shop = await Shop.findOne({
      _id: shopId,
      admin: req.admin._id,
    });

    if (!shop) return res.status(404).json({ message: "Shop not found" });

    const number = (req.body.number || "").trim();
    if (!number) {
      return res.status(400).json({ message: "Bill number is required" });
    }

    // Prevent duplicate bill numbers within the same shop for this admin
    const exists = await Bill.findOne({
      admin: req.admin._id,
      shop: shopId,
      number,
    });
    if (exists) {
      return res
        .status(400)
        .json({ message: "Bill number already exists for this shop" });
    }

    const data = {
      ...req.body,
      admin: req.admin._id,
      shop: shopId,
      date: req.body.date || Date.now(),
      number,
    };

    computeTotals(data);

    const bill = await Bill.create(data);
    res.status(201).json(bill);
  } catch (err) {
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "Bill number already exists for this shop" });
    }
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get all bills for logged-in admin (optionally filter by shop)
export const getBills = async (req, res) => {
  try {
    const filter = { admin: req.admin._id };

    const shopId = req.params.shopId || req.query.shopId;
    if (shopId) filter.shop = shopId;

    const { date } = req.query || {};
    if (date) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: "Invalid date filter" });
      }
      const start = new Date(parsed);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      filter.date = { $gte: start, $lt: end };
    }

    const isShopScoped = Boolean(req.params.shopId);

    const bills = await Bill.find(filter)
      .select(
        "number date grandTotal remaining status subTotal discount shop items paymentType createdAt updatedAt"
      )
      .populate("shop", "name code contactPerson phone")
      .sort({ date: -1, createdAt: -1 })
      .lean();

    if (!bills.length) {
      return res.json([]);
    }

    const billIds = bills.map((bill) => bill._id);
    const paymentTotals = await BillPayment.aggregate([
      { $match: { billId: { $in: billIds } } },
      { $group: { _id: "$billId", totalPaid: { $sum: "$amount" } } },
    ]);

    const paidMap = paymentTotals.reduce((acc, curr) => {
      acc[curr._id.toString()] = curr.totalPaid || 0;
      return acc;
    }, {});

    const enhanced = bills.map((bill) => {
      const id = bill._id?.toString?.() || String(bill._id);
      const paid = Number(paidMap[id] || 0);
      const grand = Number(bill.grandTotal || 0);
      const remaining = Math.max(0, Number((grand - paid).toFixed(2)));
      let status = bill.status;
      if (!status) {
        status =
          paid >= grand ? "paid" : paid > 0 ? "partially paid" : "unpaid";
      }

      return {
        bill,
        paid,
        grand,
        remaining,
        status,
      };
    });

    if (isShopScoped) {
      const shopScopedResult = enhanced.map(
        ({ bill, paid, remaining, status }) => ({
          ...bill,
          totalPaid: paid,
          remaining,
          status,
        })
      );
      return res.json(shopScopedResult);
    }

    const result = enhanced.map(({ bill, paid, grand, remaining, status }) => {
      const id = bill._id?.toString?.() || String(bill._id);
      const shopDoc =
        bill && bill.shop && typeof bill.shop === "object" ? bill.shop : null;

      let resolvedShopId = "";
      if (shopDoc && shopDoc._id) {
        resolvedShopId = shopDoc._id.toString();
      } else if (bill && bill.shop && typeof bill.shop !== "object") {
        resolvedShopId = String(bill.shop);
      }

      const shopName = shopDoc ? shopDoc.name || "" : "";

      return {
        _id: id,
        number: bill.number,
        date: bill.date ? new Date(bill.date).toISOString() : null,
        grandTotal: grand,
        subTotal: Number(bill.subTotal || 0),
        discount: Number(bill.discount || 0),
        paymentType: bill.paymentType || null,
        createdAt: bill.createdAt,
        updatedAt: bill.updatedAt,
        itemsCount: Array.isArray(bill.items) ? bill.items.length : 0,
        totalPaid: paid,
        remaining,
        status,
        shopName,
        shopId: resolvedShopId,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get one bill (owner only)
export const getBill = async (req, res) => {
  try {
    const bill = await Bill.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Update bill
export const updateBill = async (req, res) => {
  try {
    const data = { ...req.body };

    // If bill number is being changed, ensure uniqueness in the same shop
    if (data.number !== undefined) {
      data.number = String(data.number).trim();
      const current = await Bill.findOne({
        _id: req.params.id,
        admin: req.admin._id,
      });
      if (!current) return res.status(404).json({ message: "Bill not found" });
      if (data.number) {
        const conflict = await Bill.findOne({
          _id: { $ne: req.params.id },
          admin: req.admin._id,
          shop: current.shop,
          number: data.number,
        });
        if (conflict) {
          return res
            .status(400)
            .json({ message: "Bill number already exists for this shop" });
        }
      } else {
        return res.status(400).json({ message: "Bill number is required" });
      }
    }

    computeTotals(data);
    const bill = await Bill.findOneAndUpdate(
      { _id: req.params.id, admin: req.admin._id },
      data,
      { new: true }
    );
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json(bill);
  } catch (err) {
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "Bill number already exists for this shop" });
    }
    res.status(500).json({ message: err.message });
  }
};

// ✅ Delete bill
export const deleteBill = async (req, res) => {
  try {
    const bill = await Bill.findOneAndDelete({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!bill) return res.status(404).json({ message: "Bill not found" });

    // Cascade delete related payments for this bill
    await BillPayment.deleteMany({ billId: bill._id });

    res.json({ message: "Bill deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
