import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GatekeeperLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "GATEKEEPER" && user.role !== "ADMIN")) redirect("/messages");
  return <>{children}</>;
}
