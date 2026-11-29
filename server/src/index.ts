import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { auth } from "./config/auth.js";
import { connectDB, disconnectDB, ensureIndexes } from "./config/db.js";
import routes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Better Auth must be mounted before the JSON body parser.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "ok",
      service: "studypartner-api",
      time: new Date().toISOString(),
    },
  });
});

app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

let server: ReturnType<typeof app.listen> | undefined;

async function bootstrap(): Promise<void> {
  await connectDB();
  await ensureIndexes();
  server = app.listen(env.PORT, () => {
    console.log(`✅ StudyPartner API listening on ${env.BETTER_AUTH_URL} (port ${env.PORT})`);
    console.log(`   Client origin: ${env.CLIENT_URL}`);
    console.log(`   Database: ${env.MONGODB_DB}`);
    console.log(
      `   Google auth: ${env.googleEnabled ? "enabled" : "disabled"} · File storage: ${
        env.cloudinaryEnabled ? "cloudinary" : "external URLs only"
      }`,
    );
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received – shutting down.`);
  server?.close();
  await disconnectDB();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

bootstrap().catch((error) => {
  console.error("❌ Failed to start StudyPartner API:", error);
  process.exit(1);
});
