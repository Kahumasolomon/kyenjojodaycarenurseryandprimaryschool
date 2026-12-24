import { redirect } from "next/navigation";
import { requireGateAccess } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GatekeeperLayout({ children }: { children: React.ReactNode }) {
  await requireGateAccess();
  return <>{children}</>;
}
