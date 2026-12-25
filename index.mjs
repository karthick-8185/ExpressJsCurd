import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import userRoutes from "./routes/userRoutes.mjs";
import User from "./models/users.mjs";
import { createAgent } from "langchain";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use("/api/users", userRoutes);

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

const agent = createAgent({
  model: "google-genai:gemini-3.5-flash",
  tools: [],
  systemPrompt: "you are an helpful ai assiatance",
});

// app.post("/chat", async(req,res)) =>{
//   const {query}=

// };

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
