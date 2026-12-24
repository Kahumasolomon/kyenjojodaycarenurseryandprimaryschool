import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ParentMessagesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");
  redirect("/messages");
}
