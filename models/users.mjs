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
    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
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
