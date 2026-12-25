import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Hidden by default in queries
    },
    role: {
      type: String,
      enum: {
        values: ["admin", "user"],
        message: "{VALUE} is not a supported role",
      },
      default: "user",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { id: false, timestamps: true },
);

userSchema.index(
  { id: 1 },
  {
    unique: true,
    partialFilterExpression: { id: { $type: "number" } },
  },
);

export default mongoose.model("Users", userSchema);
