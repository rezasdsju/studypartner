import { connectDB, disconnectDB, ensureIndexes } from "../config/db.js";

async function main(): Promise<void> {
  await connectDB();
  await ensureIndexes();
  console.log("✅ Application indexes synchronized.");
  await disconnectDB();
}

main().catch(async (error) => {
  console.error("❌ Index sync failed:", error);
  await disconnectDB().catch(() => undefined);
  process.exit(1);
});
