import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import MessagesInboxPage from "@/app/messages/page";

export const dynamic = "force-dynamic";

export default async function TeacherMessagesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  return <MessagesInboxPage />;
}
