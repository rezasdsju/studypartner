import { ObjectId } from "mongodb";
import { auth } from "../config/auth.js";
import { env } from "../config/env.js";
import { collections, connectDB, disconnectDB, ensureIndexes } from "../config/db.js";
import { ensureProfile } from "../services/scholar.service.js";

async function main(): Promise<void> {
  await connectDB();
  await ensureIndexes();

  const email = env.ADMIN_EMAIL.toLowerCase();
  let user = await collections.users.findOne({ email });

  if (!user) {
    console.log(`Creating admin account ${email}…`);
    const result = await auth.api.signUpEmail({
      body: {
        name: env.ADMIN_NAME,
        email,
        password: env.ADMIN_PASSWORD,
      },
    });
    const createdId = new ObjectId(result.user.id);
    user = await collections.users.findOne({ _id: createdId });
    if (!user) throw new Error("Admin user was created but could not be reloaded.");
    await ensureProfile(createdId);
  } else {
    console.log(`Account ${email} already exists – promoting to admin.`);
  }

  await collections.users.updateOne(
    { _id: user._id },
    { $set: { role: "admin", status: "active", suspendedAt: null, updatedAt: new Date() } },
  );

  console.log("\n✅ Admin ready");
  console.log(`   Email:    ${email}`);
  console.log(`   Password: ${env.ADMIN_PASSWORD}`);
  console.log("   Change the password after your first sign-in.\n");

  await disconnectDB();
}

main().catch(async (error) => {
  console.error("❌ Seed failed:", error);
  await disconnectDB().catch(() => undefined);
  process.exit(1);
});
