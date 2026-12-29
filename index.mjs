import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import userRoutes from "./routes/userRoutes.mjs";
import expenseRoutes from "./routes/expenseRoutes.mjs";
import User from "./models/users.mjs";
import { AiChat } from "./controllers/usersControllers.mjs";

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use("/api/users", userRoutes);
app.use("/api/expenses", expenseRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await User.updateMany(
      { isDeleted: { $exists: false } },
      { $set: { isDeleted: false } },
    );
    console.log("MongoDB connected");
  })
  .catch((err) => {
    console.log(err);
    process.exit(1);
  });

app.post("/chat", AiChat);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
