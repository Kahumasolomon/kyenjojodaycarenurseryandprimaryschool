import { prisma } from "./db";

export async function logAction(userId: string, action: string, details: string) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, details },
    });
  } catch (error) {
    console.error("Failed to write audit log", error);
  }
}