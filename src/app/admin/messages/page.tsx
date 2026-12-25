import { requireAdmin } from "@/lib/session";
import MessagesInboxPage from "@/app/messages/page";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdmin();
  return <MessagesInboxPage />;
}
