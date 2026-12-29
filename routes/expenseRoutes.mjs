import express from "express";
import { protect } from "../middlewares/authMiddleware.mjs";
import {
  getExpensesById,
  postExpense,
} from "../controllers/expenseControllers.mjs";

const router = express.Router();

router.post("/postExpenses/:id", protect, postExpense);
router.get("/getExpense/:id", protect, getExpensesById);

export default router;
