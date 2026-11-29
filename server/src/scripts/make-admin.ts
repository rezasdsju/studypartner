import { collections, connectDB, disconnectDB } from "../config/db.js";

async function main(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: npm run make-admin -- <email>");
    process.exit(1);
  }

  await connectDB();
  const user = await collections.users.findOne({ email });
  if (!user) {
    console.error(`No account found for ${email}. Register the account first.`);
    await disconnectDB();
    process.exit(1);
  }

  await collections.users.updateOne(
    { _id: user._id },
    { $set: { role: "admin", status: "active", updatedAt: new Date() } },
  );
  console.log(`✅ ${email} is now an administrator.`);
  await disconnectDB();
}

main().catch(async (error) => {
  console.error("❌ Failed:", error);
  await disconnectDB().catch(() => undefined);
  process.exit(1);
});
