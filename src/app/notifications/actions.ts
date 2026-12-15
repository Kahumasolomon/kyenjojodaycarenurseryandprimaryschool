"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function markNotificationReadAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;

  const notificationId = String(formData.get("notificationId") || "");
  if (!notificationId) return;

  await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.id, isRead: false },
    data: { isRead: true },
  });

  revalidatePath("/notifications");
  revalidatePath("/parent");
  revalidatePath("/teacher");
  revalidatePath("/admin");
  revalidatePath("/bursar");
}

export async function markAllNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) return;

  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });

  revalidatePath("/notifications");
  revalidatePath("/parent");
  revalidatePath("/teacher");
  revalidatePath("/admin");
  revalidatePath("/bursar");
}
