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
              <div key={doc.id} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-primary">{doc.title}</h3>
                  {doc.description && <p className="text-xs text-gray-600">{doc.description}</p>}
                  <p className="text-[10px] text-gray-400 mt-1">{doc.fileType} File</p>
                </div>
                <a 
                  href={doc.fileUrl} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark sm:w-auto"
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