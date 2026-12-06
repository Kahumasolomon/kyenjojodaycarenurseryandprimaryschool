import { prisma } from "@/lib/db";

export default async function LearningMaterials({ classLevel }: { classLevel: string }) {
  const materials = await prisma.learningMaterial.findMany({
    where: { classLevel },
    orderBy: { createdAt: "desc" },
    take: 5
  });

  if (materials.length === 0) return null;

  return (
    <div className="mt-4">
      <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Learning Materials</h3>
      <div className="space-y-2">
        {materials.map(m => (
          <div key={m.id} className="flex justify-between items-center bg-blue-50 p-2 rounded text-sm border border-blue-100">
            <div>
              <p className="font-medium text-primary">{m.title}</p>
              <p className="text-[10px] text-gray-500">{m.subject || "General"} | {m.fileType}</p>
            </div>
            <a 
              href={m.fileUrl} 
              target="_blank" 
              rel="noreferrer"
              className="bg-primary text-white px-3 py-1 rounded text-xs font-semibold hover:bg-primary-dark"
            >
              Download
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}