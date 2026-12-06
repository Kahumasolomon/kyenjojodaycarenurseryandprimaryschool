import { prisma } from "@/lib/db";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  const documents = await prisma.document.findMany({
    where: { audience: "PUBLIC" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main id="main">
      <PageHeader title="Downloads" description="Public documents, forms, and resources." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        {documents.length === 0 ? (
          <p className="text-sm text-gray-500">No public documents available for download yet.</p>
        ) : (
          <div className="space-y-3">
            {documents.map(doc => (
              <div key={doc.id} className="flex items-center justify-between bg-white p-4 rounded border border-gray-200 shadow-sm">
                <div>
                  <h3 className="font-semibold text-primary">{doc.title}</h3>
                  {doc.description && <p className="text-xs text-gray-600">{doc.description}</p>}
                  <p className="text-[10px] text-gray-400 mt-1">{doc.fileType} File</p>
                </div>
                <a 
                  href={doc.fileUrl} 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold hover:bg-primary-dark transition"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}