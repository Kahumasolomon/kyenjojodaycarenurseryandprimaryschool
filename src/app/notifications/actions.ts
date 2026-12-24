"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function markNotificationReadAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "OTHER_STAFF") redirect("/messages");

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

/** Open only the signed-in user's own notification destination and mark it read. */
export async function openNotificationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;

  const notificationId = String(formData.get("notificationId") || "");
  if (!notificationId) return;

  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId: user.id },
    select: { link: true },
  });
  if (!notification) return;

  // Opening a notification counts as viewing it, so remove only this user's
  // notification after safely reading its destination.
  await prisma.notification.deleteMany({
    where: { id: notificationId, userId: user.id },
  });

  revalidatePath("/notifications");
  revalidatePath("/parent");
  revalidatePath("/teacher");
  revalidatePath("/admin");
  revalidatePath("/bursar");

  const destination = notification.link;
  if (destination && destination.startsWith("/") && !destination.startsWith("//") && !destination.includes(String.fromCharCode(92))) {
    redirect(destination);
  }
}
