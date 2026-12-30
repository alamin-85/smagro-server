const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const {
  authMiddleware,
  adminMiddleware,
} = require("../middleware/authMiddleware");

const router = express.Router();

const COLLECTION = "businessTransactions";

// Allowed transaction types
const TYPES = ["sale", "purchase", "expense"];

// GET: Business হিসাবের সব Transaction
router.get("/", authMiddleware, async (req, res) => {
  try {
    const db = getDB();

    const transactions = await db
      .collection(COLLECTION)
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Business GET Error:", error);

    res.status(500).json({
      success: false,
      message: "Business হিসাব লোড করা যায়নি",
    });
  }
});

// POST: নতুন Business Transaction
router.post("/", authMiddleware, async (req, res) => {
  try {
    const db = getDB();

    const { type, title, amount, description, paymentMethod } = req.body;

    if (!TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction type",
      });
    }

    if (!title || !amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Title এবং valid amount দিতে হবে",
      });
    }

    const transaction = {
      type,
      title,
      amount: Number(amount),
      description: description || "",
      paymentMethod: paymentMethod || "Cash",

      createdBy: req.user?.id || req.user?._id || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db
      .collection(COLLECTION)
      .insertOne(transaction);

    res.status(201).json({
      success: true,
      message: "Business Transaction Created",
      transaction: {
        ...transaction,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Business POST Error:", error);

    res.status(500).json({
      success: false,
      message: "Transaction তৈরি করা যায়নি",
    });
  }
});

// PUT: Transaction Update
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const db = getDB();

    const { id } = req.params;
    const { type, title, amount, description, paymentMethod } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Transaction ID",
      });
    }

    if (type && !TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction type",
      });
    }

    const updateData = {
      updatedAt: new Date(),
    };

    if (type) updateData.type = type;
    if (title) updateData.title = title;
    if (amount !== undefined) {
      if (Number(amount) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Amount must be positive",
        });
      }

      updateData.amount = Number(amount);
    }

    if (description !== undefined) {
      updateData.description = description;
    }

    if (paymentMethod) {
      updateData.paymentMethod = paymentMethod;
    }

    const result = await db
      .collection(COLLECTION)
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: updateData }
      );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: "Transaction পাওয়া যায়নি",
      });
    }

    res.status(200).json({
      success: true,
      message: "Transaction Updated",
    });
  } catch (error) {
    console.error("Business PUT Error:", error);

    res.status(500).json({
      success: false,
      message: "Transaction Update করা যায়নি",
    });
  }
});

// DELETE: Admin Only
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const userRole = req.user?.role;

    if (userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only Admin Can Delete Business Transactions",
      });
    }

    const db = getDB();
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Transaction ID",
      });
    }

    const result = await db
      .collection(COLLECTION)
      .deleteOne({
        _id: new ObjectId(id),
      });

    if (!result.deletedCount) {
      return res.status(404).json({
        success: false,
        message: "Transaction পাওয়া যায়নি",
      });
    }

    res.status(200).json({
      success: true,
      message: "Transaction Deleted",
    });
  } catch (error) {
    console.error("Business DELETE Error:", error);

    res.status(500).json({
      success: false,
      message: "Transaction Delete করা যায়নি",
    });
  }
});

module.exports = router;