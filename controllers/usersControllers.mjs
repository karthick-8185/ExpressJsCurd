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

const getWeather = tool(
  async ({ city }) => {
    const geocodingUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geocodingUrl.search = new URLSearchParams({
      name: city,
      count: "1",
      language: "en",
      format: "json",
    });

    const geocodingResponse = await fetch(geocodingUrl);
    if (!geocodingResponse.ok) {
      throw new Error(`City lookup failed with status ${geocodingResponse.status}`);
    }

    const geocodingData = await geocodingResponse.json();
    const location = geocodingData.results?.[0];
    if (!location) {
      throw new Error(`Could not find a location for "${city}"`);
    }

    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.search = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
      timezone: "auto",
    });

    const forecastResponse = await fetch(forecastUrl);
    if (!forecastResponse.ok) {
      throw new Error(`Weather lookup failed with status ${forecastResponse.status}`);
    }

    const forecastData = await forecastResponse.json();
    const current = forecastData.current;
    if (!current) {
      throw new Error(`Current weather is unavailable for "${city}"`);
    }

    const weatherDescriptions = {
      0: "clear sky",
      1: "mainly clear",
      2: "partly cloudy",
      3: "overcast",
      45: "fog",
      48: "depositing rime fog",
      51: "light drizzle",
      53: "moderate drizzle",
      55: "dense drizzle",
      61: "slight rain",
      63: "moderate rain",
      65: "heavy rain",
      71: "slight snow",
      73: "moderate snow",
      75: "heavy snow",
      80: "slight rain showers",
      81: "moderate rain showers",
      82: "violent rain showers",
      95: "thunderstorm",
      96: "thunderstorm with slight hail",
      99: "thunderstorm with heavy hail",
    };
    const condition =
      weatherDescriptions[current.weather_code] ??
      `weather code ${current.weather_code}`;

    return `Current weather in ${location.name}, ${location.country}: ${current.temperature_2m}°C, feels like ${current.apparent_temperature}°C, ${condition}, humidity ${current.relative_humidity_2m}%, wind ${current.wind_speed_10m} km/h.`;
  },
  {
    name: "weather",
    description: "Get the current weather for a city by name",
    schema: z.object({
      city: z.string().trim().min(1),
    }),
  },
);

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
    const pageParam = req.query.page ?? "1";
    const limitParam = req.query.limit ?? "10";

    if (
      typeof pageParam !== "string" ||
      !/^\d+$/.test(pageParam) ||
      typeof limitParam !== "string" ||
      !/^\d+$/.test(limitParam)
    ) {
      return res.status(400).json({
        success: false,
        message: "page and limit must be positive integers",
      });
    }

    const page = Number(pageParam);
    const limit = Number(limitParam);
    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "page must be positive and limit must be between 1 and 100",
      });
    }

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

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select("-__v")
        .sort({ createdAt: sort === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(totalUsers / limit);

    return res.status(200).json({
      success: true,
      data: users,
      pagination: {
        currentPage: page,
        pageSize: limit,
        totalUsers,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && totalPages > 0,
      },
      message: "Users retrieved successfully",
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
  tools: [AddTool, SubtractTool, getWeather],
  systemPrompt:
    "You are a helpful assistant. Use arithmetic tools for calculations and the weather tool for current weather. Do not guess current weather.",
});

export const AiChat = async (req, res) => {
  const { query } = req.body;
  try {
    const result = await agent.invoke({
      messages: [{ role: "user", content: query }],
    });
    const response = result?.messages?.at(-1).content;
    res.status(200).json({ response: response });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
