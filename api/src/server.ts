import cors from "cors";
import express from "express";
import path from "path";

import { env } from "./config/env";
import { healthRouter } from "./routes/health";
import { customerRouter } from "./routes/customer";
import { restaurantsRouter } from "./routes/restaurants";
import { restaurantAuthRouter } from "./routes/restaurantAuth";
import { riderRouter } from "./routes/rider";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.use("/api", healthRouter);
app.use("/api", customerRouter);
app.use("/api", restaurantAuthRouter);
app.use("/api", restaurantsRouter);
app.use("/api", riderRouter);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // eslint-disable-next-line no-console
  console.error(error);
  res.status(500).json({
    message: "Internal server error.",
  });
});

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`NaijaEats API listening on port ${env.port}`);
});
