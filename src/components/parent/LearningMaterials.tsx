import { prisma } from "@/lib/db";

export default async function LearningMaterials({ classLevel }: { classLevel: string }) {
  const materials = await prisma.learningMaterial.findMany({
    where: { classLevel },
    include: { teacher: { include: { user: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  if (materials.length === 0) return null;

  return (
    <details className="mt-4 rounded-xl border border-slate-200 bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 [&::-webkit-details-marker]:hidden">
        <span>Learning Materials</span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{materials.length} available</span>
          <span aria-hidden="true" className="text-slate-400">⌄</span>
        </span>
      </summary>
      <div className="space-y-2 border-t border-slate-100 p-3 sm:p-4">
        {materials.map((item) => (
          <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-blue-100 bg-blue-50 p-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-primary">{item.title}</p>
              <p className="text-xs text-gray-600">{item.subject || "General class material"} · {item.fileType} · {item.createdAt.toLocaleDateString()}</p>
              {item.teacher.user?.name && <p className="text-xs text-gray-500">Uploaded by {item.teacher.user.name}</p>}
              {item.description && <p className="mt-1 text-xs text-gray-600">{item.description}</p>}
            </div>
            <a
              href={item.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Download
            </a>
          </article>
        ))}
      </div>
    </details>
  );
}
