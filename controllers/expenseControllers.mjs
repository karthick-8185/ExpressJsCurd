import Expense from "../models/expense.mjs";

export const postExpense = async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isSafeInteger(userId) || userId < 1) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (userId !== req.user.id) {
      return res
        .status(403)
        .json({ message: "You can only add expenses to your own account" });
    }

    const { title, amount, category, date, notes } = req.body ?? {};

    const expense = await Expense.create({
      //   user: req.user._id,
      userId,
      title,
      amount,
      category,
      date,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    const isValidationError =
      error.name === "ValidationError" || error.name === "CastError";

    return res.status(isValidationError ? 400 : 500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getExpensesById = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    if (expense.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense retrieved successfully",
      data: expense,
    });
  } catch (error) {
    console.log(error, "rrttttttttt");
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getExpenseTotalsByCategory = async (req, res) => {
  try {
    const totals = await Expense.aggregate([
      { $match: { userId: req.user.id } },
      {
        $group: {
          _id: "$category",
          totalSpent: { $sum: "$amount" },
        },
      },
      {
        $project: {
          _id: 0,
          category: "$_id",
          totalSpent: 1,
        },
      },
      { $sort: { category: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: totals,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({
       _id: req.params.id,
       userId: req.user.id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
         message: "Expense not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
       return res.status(400).json({
         success: false,
         message: "Invalid expense ID",
       });
    }

    return res.status(500).json({
       success: false,
       message: error.message,
    });
  }
};
