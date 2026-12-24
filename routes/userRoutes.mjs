import express from "express";
import {
  createUsers,
  getAllUsers,
  getUserById,
  updateuserById,
} from "../controllers/usersControllers.mjs";

const router = express.Router();

router.post("/", createUsers);
router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.put("/:id", updateuserById);

export default router;
