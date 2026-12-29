import { PrismaClient } from "@prisma/client";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);
const prisma = new PrismaClient();

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env before seeding.");
  }

  // Clean up old Admin table if it exists, then create the new User
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`User ${email} already exists — skipping creation.`);
  } else {
    await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        name: "Initial Administrator",
        role: "ADMIN",
      },
    });
    console.log(`✓ Admin User created: ${email}`);
  }

  const defaults: Record<string, string> = {
    school_name: "Kyenjojo Daycare Nursery and Primary School",
    motto: "Education is an Investment",
    location: "Kyenjojo, Uganda",
    phone: "",
    email: "",
    whatsapp: "",
    map_url: "https://maps.google.com/?q=Kyenjojo,Uganda",
    youtube: "",
    tiktok: "",
    facebook: "",
    logo_path: "",
  };

  for (const [key, value] of Object.entries(defaults)) {
    await prisma.schoolSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }
  console.log("✓ School settings initialised.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());