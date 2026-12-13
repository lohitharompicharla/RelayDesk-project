import { connectDatabase, disconnectDatabase } from "./connect.js";
import { ensureDemoSeeded } from "./seed.js";

async function main() {
  await connectDatabase();
  const res = await ensureDemoSeeded();
  console.log(res.seeded ? "Seeded demo data." : "Demo data already exists.");
  await disconnectDatabase();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
