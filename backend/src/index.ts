import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { cfg } from "./config.js";
import { connectMongo } from "./db/mongo.js";
import { api } from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// 1. middleware that prepares every request
app.use(cors({ origin: cfg.clientOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// 2. routes
app.get("/", (_req, res) => {
  res.json({ msg: "hello welcome" });
});
app.use("/api", api);

// 3. error handler must come after all routes
app.use(errorHandler);

async function startServer() {
  try {
    await connectMongo();
    app.listen(cfg.port, () => {
      console.log(`Server is running at port ${cfg.port}`);
    });
  } catch (err) {
    console.error("Could not connect to MongoDB:", (err as Error).message);
    process.exit(1);
  }
}

startServer();