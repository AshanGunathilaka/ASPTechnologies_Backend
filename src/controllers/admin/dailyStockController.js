import DailyStock from "../../models/admin/DailyStock.js";

// ✅ Create daily stock record
export const createDailyStock = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date, items, note } = req.body;

    const existing = await DailyStock.findOne({
      admin: adminId,
      date: {
        $gte: new Date(date).setHours(0, 0, 0, 0),
        $lt: new Date(date).setHours(23, 59, 59, 999),
      },
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Daily stock already exists for this date." });
    }

    const dailyStock = await DailyStock.create({
      admin: adminId,
      date,
      items,
      note,
    });
    res.status(201).json(dailyStock);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get all daily stock records
export const getAllDailyStocks = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const stocks = await DailyStock.find({ admin: adminId }).sort({ date: -1 });
    res.json(stocks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get single daily stock record
export const getDailyStockById = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const stock = await DailyStock.findOne({
      _id: req.params.id,
      admin: adminId,
    });
    if (!stock) return res.status(404).json({ message: "Record not found" });
    res.json(stock);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Update daily stock (full replacement logic)
export const updateDailyStock = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date, items, note } = req.body;

    // Find stock
    const stock = await DailyStock.findOne({
      _id: req.params.id,
      admin: adminId,
    });
    if (!stock) return res.status(404).json({ message: "Record not found" });

    // ✅ Replace items completely with new ones from frontend
    stock.date = date || stock.date;
    stock.note = note || stock.note;
    stock.items = items.map((item) => {
      const expected = item.startingQty - item.soldQty;
      const match =
        item.actualRemainingQty !== undefined
          ? expected === item.actualRemainingQty
            ? "Matched"
            : "Mismatched"
          : "Matched";

      return {
        productName: item.productName,
        startingQty: item.startingQty,
        soldQty: item.soldQty,
        actualRemainingQty: item.actualRemainingQty,
        expectedRemainingQty: expected,
        matchStatus: match,
      };
    });

    await stock.save();

    res.json({
      message: "Daily stock updated successfully",
      data: stock,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Delete daily stock
export const deleteDailyStock = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const stock = await DailyStock.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });
    if (!stock) return res.status(404).json({ message: "Record not found" });
    res.json({ message: "Record deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
