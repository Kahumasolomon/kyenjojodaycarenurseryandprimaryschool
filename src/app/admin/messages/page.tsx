import { requireAdmin } from "@/lib/session";
import MessagesInboxPage from "@/app/messages/page";
import MessagingRestrictions from "./MessagingRestrictions";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdmin();
  return <><div className="mx-auto w-full max-w-6xl px-3 pt-4 sm:px-6"><MessagingRestrictions /></div><MessagesInboxPage /></>;
}
