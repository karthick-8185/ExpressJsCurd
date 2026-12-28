import express from "express";
import {
  // createUsers,
  deleteUserById,
  getAllUsers,
  getUserById,
  patchUser,
  updateuserById,
  register,
  login,
  AiChat,
} from "../controllers/usersControllers.mjs";
import { protect } from "../middlewares/authMiddleware.mjs";
import { postExpense } from "../controllers/expenseControllers.mjs";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/aichat", AiChat);
router.get("/", protect, getAllUsers);
router.get("/:id", protect, getUserById);
router.put("/:id", protect, updateuserById);
router.patch("/:id", protect, patchUser);
router.delete("/:id", protect, deleteUserById);
router.post("/postExpenses/:id", protect, postExpense);

export default router;
