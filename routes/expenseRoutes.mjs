import express from "express";
import { protect } from "../middlewares/authMiddleware.mjs";
import {
  deleteExpense,
  getExpenseTotalsByCategory,
  getExpensesById,
  postExpense,
  updateExpenses,
} from "../controllers/expenseControllers.mjs";

const router = express.Router();

router.post("/postExpenses/:id", protect, postExpense);
router.get("/getExpense/:id", protect, getExpensesById);
router.patch("/patchExpense/:id", protect, updateExpenses);
router.delete("/deleteExpense/:id", protect, deleteExpense);
router.get("/summary/byCategory", protect, getExpenseTotalsByCategory);

export default router;
