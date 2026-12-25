import express from "express";
import {
  createUsers,
  deleteUserById,
  getAllUsers,
  getUserById,
  patchUser,
  updateuserById,
} from "../controllers/usersControllers.mjs";

const router = express.Router();

router.post("/", createUsers);
router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.put("/:id", updateuserById);
router.patch("/:id", patchUser);
router.delete("/:id", deleteUserById);

export default router;
