import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatUgandaTime(date: Date) {
  return new Intl.DateTimeFormat("en-UG", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

export async function GET() {
  await requireAdmin();

  const generatedAt = new Date();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (value: string) => controller.enqueue(encoder.encode(value));
      try {
        write("KYENJOJO DAY CARE NURSERY AND PRIMARY SCHOOL\r\n");
        write("SYSTEM AUDIT LOG\r\n");
        write("=".repeat(72) + "\r\n");
        write(`Generated: ${formatUgandaTime(generatedAt)} (Uganda time)\r\n`);
        write("This is a point-in-time export. Download again to include newer events.\r\n");
        write("The database remains the official, continuously updated audit record.\r\n");
        write("=".repeat(72) + "\r\n\r\n");

        let cursor: { id: string } | undefined;
        let exported = 0;
        while (true) {
          const batch = await prisma.auditLog.findMany({
            take: 500,
            ...(cursor ? { skip: 1, cursor } : {}),
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: { id: true, userId: true, action: true, details: true, createdAt: true },
          });
          if (batch.length === 0) break;

          const userIds = [...new Set(batch.map((entry) => entry.userId))];
          const users = await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, role: true },
          });
          const userMap = new Map(users.map((user) => [user.id, user]));

          for (const entry of batch) {
            const actor = userMap.get(entry.userId);
            write(`ENTRY ${exported + 1}\r\n`);
            write(`Timestamp: ${formatUgandaTime(entry.createdAt)} (Uganda time)\r\n`);
            write(`User: ${actor?.name || "Unknown user"}\r\n`);
            write(`Role: ${actor?.role || "Unknown role"}\r\n`);
            write(`Action: ${entry.action}\r\n`);
            write(`Entry ID: ${entry.id}\r\n`);
            write("Details:\r\n");
            write((entry.details || "(No details recorded)").replace(/\r?\n/g, "\r\n") + "\r\n");
            write("-".repeat(72) + "\r\n\r\n");
            exported += 1;
          }
          cursor = { id: batch[batch.length - 1].id };
          if (batch.length < 500) break;
        }

        write(`TOTAL ENTRIES EXPORTED: ${exported}\r\n`);
        controller.close();
      } catch (error) {
        console.error("System audit log export failed", error);
        controller.error(error);
      }
    },
  });

  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" }).format(generatedAt);
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="system-audit-log-${date}.txt"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
