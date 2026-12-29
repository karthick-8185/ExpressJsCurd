import express from "express";
import { protect } from "../middlewares/authMiddleware.mjs";
import {
  deleteExpense,
  getExpenseTotalsByCategory,
  getExpensesById,
  postExpense,
} from "../controllers/expenseControllers.mjs";

const router = express.Router();

router.post("/postExpenses/:id", protect, postExpense);
router.get("/getExpense/:id", protect, getExpensesById);
router.delete("/deleteExpense/:id", protect, deleteExpense);
router.get("/summary/by-category", protect, getExpenseTotalsByCategory);

export default router;
