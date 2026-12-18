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
    <section className="mt-4">
      <h3 className="mb-3 border-b pb-2 font-semibold text-gray-800">Learning Materials</h3>
      <div className="space-y-2">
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
              className="rounded bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
            >
              Download
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
