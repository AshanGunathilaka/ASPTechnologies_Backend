import Expense from "../../models/admin/Expense.js";

// Normalize a date to day range
const dayRange = (date) => ({
  $gte: new Date(date).setHours(0, 0, 0, 0),
  $lt: new Date(date).setHours(23, 59, 59, 999),
});

// Create or append expense entry for a day
export const addExpense = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date, purpose, amount, outTo, category, note, noteDay } = req.body;

    if (!date || !purpose || amount === undefined) {
      return res
        .status(400)
        .json({ message: "date, purpose and amount are required" });
    }

    const existing = await Expense.findOne({
      admin: adminId,
      date: dayRange(date),
    });
    const entry = { purpose, amount, outTo, category, note };

    if (existing) {
      existing.entries.push(entry);
      if (noteDay) existing.noteDay = noteDay;
      await existing.save();
      return res.status(201).json(existing);
    }

    const created = await Expense.create({
      admin: adminId,
      date,
      entries: [entry],
      noteDay,
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all expense days for admin
export const getAllExpenses = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const expenses = await Expense.find({ admin: adminId }).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get one expense day
export const getExpenseById = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Expense.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Expense day not found" });
    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a whole day (replace entries)
export const updateExpenseDay = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date, entries, noteDay } = req.body;
    const doc = await Expense.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Expense day not found" });

    if (date) doc.date = date;
    if (Array.isArray(entries)) doc.entries = entries;
    if (noteDay !== undefined) doc.noteDay = noteDay;
    await doc.save();
    res.json({ message: "Expense day updated", data: doc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a day
export const deleteExpenseDay = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Expense.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });
    if (!doc) return res.status(404).json({ message: "Expense day not found" });
    res.json({ message: "Expense day deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a single entry from a day
export const deleteExpenseEntry = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { id, entryId } = req.params;
    const doc = await Expense.findOne({ _id: id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Expense day not found" });
    doc.entries = (doc.entries || []).filter(
      (e) => String(e._id) !== String(entryId)
    );
    await doc.save();
    res.json({ message: "Expense entry deleted", data: doc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
