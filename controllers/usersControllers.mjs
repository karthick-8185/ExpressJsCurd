import User from "../models/users.mjs";
import Counter from "../models/counter.mjs";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { createAgent, tool } from "langchain";
import z from "zod";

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

const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

const AddTool = tool(
  async ({ a, b }) => {
    console.log();
    return String(a + b);
    console.log("add called");
  },
  {
    name: "add",
    description: "Add two numbers",
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  },
);

const SubtractTool = tool(async ({ a, b }) => String(a - b), {
  name: "subtract",
  description: "Subtract the second number from the first",
  schema: z.object({
    a: z.number(),
    b: z.number(),
  }),
});

export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate the next numeric id using your helper
    const nextId = await getNextUserId();

    const user = await User.create({
      id: nextId,
      name,
      email,
      password: hashedPassword,
      role,
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      token,
      success: true,
      message: "User registred successfully",
      data: user,
      // user: {
      //   id: user.id,
      //   name: user.name,
      //   email: user.email,
      //   role: user.role,
      // },
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Explicitly include password since select: false is set on the schema
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      token,
      message: "User logged in successfully",
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      // user: {
      //   id: user.id,
      //   name: user.name,
      //   email: user.email,
      //   role: user.role,
      // },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// export const createUsers = async (req, res) => {
//   try {
//     const { name, email, gender, status } = req.body;
//     const userExists = await User.findOne({ email });
//     if (userExists) {
//       return res
//         .status(409)
//         .json({ success: false, message: "Email already exists" });
//     }
//     const id = await getNextUserId();
//     const user = await User.create({
//       id,
//       name,
//       email,
//       gender,
//       status,
//       isDeleted: false,
//     });
//     res
//       .status(201)
//       .json({
//         success: true,
//         message: "User created successfully",
//         data: user.toObject({ versionKey: false }),
//       })
//       .select("-__v");
//   } catch (error) {
//     if (error?.code === 11000 && error.keyPattern?.email) {
//       return res
//         .status(409)
//         .json({ success: false, message: "Email already exists" });
//     }
//     res.status(500).json({ message: error.message });
//   }
// };

export const getAllUsers = async (req, res) => {
  try {
    const { search, role, isDeleted, sort } = req.query;
    if (isDeleted !== undefined && !["true", "false"].includes(isDeleted)) {
      return res.status(400).json({
        success: false,
        message: "isDeleted must be either true or false",
      });
    }
    const filter = {
      isDeleted: isDeleted === "true",
    };

    if (search?.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchPattern = new RegExp(escapedSearch, "i");
      filter.$or = [{ name: searchPattern }, { email: searchPattern }];
    }

    if (role) {
      if (!["admin", "user"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Role must be either admin or user",
        });
      }
      filter.role = role;
    }

    const users = await User.find(filter)
      .select("-__v")
      //1 = ascending order
      .sort({ createdAt: sort === "asc" ? 1 : -1 });
    if (!users.length) {
      return res.status(404).json({
        success: true,
        message: "No match found",
      });
    }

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

    const user = await User.findOne({ id, isDeleted: false }).select("-__v");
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
      { id, isDeleted: false },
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
      { id, isDeleted: false },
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
    // const result = await User.findOneAndUpdate(
    //   { id, isDeleted: false },
    //   { $set: { isDeleted: true } },
    // );
    if (!result) {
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

const agent = createAgent({
  model: "google-genai:gemini-3.5-flash",
  tools: [AddTool, SubtractTool],
  systemPrompt: "you are an helpful ai assiatance Use the tools for arithmetic",
});

export const AiChat = async (req, res) => {
  const { query } = req.body;
  try {
    const result = await agent.invoke({
      messages: [{ role: "user", content: query }],
    });
    const response = result?.messages?.at(-1).content;
    res.status(200).json({ response: response });
  } catch (error) {}
};
