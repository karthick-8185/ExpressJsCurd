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

export const getExpensesById = async (req,res) =>{
  const {id}=req.params.id
  try {
    const result = Expense.findOne({id})
    res.status(201).json({
      data:result,
      sucess:true,
      message:"success"
    })
  } catch (error) {
    
  }

}