import User from "../models/users.mjs";
import Counter from "../models/counter.mjs";

const getNextUserId = async () => {
  const highestUser = await User.findOne({ id: { $type: "number" } })
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();

  await Counter.updateOne(
    { _id: "user" },
    { $max: { seq: highestUser?.id ?? 0 } },
    { upsert: true },
  );

  const counter = await Counter.findOneAndUpdate(
    { _id: "user" },
    { $inc: { seq: 1 } },
    { returnDocument: "after" },
  );

  return counter.seq;
};

export const createUsers = async (req, res) => {
  try {
    const { name, email, gender, status } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res
        .status(409)
        .json({ success: false, message: "Email already exists" });
    }
    const id = await getNextUserId();
    const user = await User.create({ id, name, email, gender, status });
    res
      .status(201)
      .json({
        success: true,
        message: "User created successfully",
        data: user.toObject({ versionKey: false }),
      })
      .select("-__v");
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.email) {
      return res
        .status(409)
        .json({ success: false, message: "Email already exists" });
    }
    res.status(500).json({ message: error.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: users,
      message: "Retrived all users sucessfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res
        .status(400)
        .json({ success: false, message: "User ID must be a positive number" });
    }

    const user = await User.findOne({ id }).select("-__v");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateuserById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res
      .status(400)
      .json({ success: false, message: "User ID must be a positive number" });
  }

  try {
    const { name, email, role } = req.body ?? {};
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (role !== undefined) updates.role = role;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true },
    ).select("-__v");
    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.email) {
      return res
        .status(409)
        .json({ success: false, message: "Email already exists" });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const patchUser = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res
      .status(400)
      .json({ success: false, message: "User ID must be a positive number" });
  }

  try {
    const { name, email, role } = req.body ?? {};
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (role !== undefined) updates.role = role;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true },
    ).select("-__v");
    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.email) {
      return res
        .status(409)
        .json({ success: false, message: "Email already exists" });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUserById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res
      .status(400)
      .json({ success: false, message: "User ID must be a positive number" });
  }

  try {
    const result = await User.deleteOne({ id });
    if (result.deletedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    return res
      .status(200)
      .json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
