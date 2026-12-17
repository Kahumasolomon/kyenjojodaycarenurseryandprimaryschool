import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import DocumentForm from "@/components/admin/DocumentForm";
import { uploadDocumentAction, deleteDocumentAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  await requireAdmin();
  const documents = await prisma.document.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <DocumentForm action={uploadDocumentAction} />
      </div>
      
      <div className="md:col-span-2 space-y-4">
        <h1 className="font-serif text-2xl font-bold text-primary">Manage Documents</h1>
        <div className="bg-white rounded border border-gray-200 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Audience</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-primary">{doc.title}</p>
                    {doc.description && <p className="text-xs text-gray-500">{doc.description}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded font-semibold">{doc.audience}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{doc.fileType}</td>
                  <td className="px-4 py-3 text-right space-x-3">
                    <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline font-semibold">Download</a>
                    <ConfirmSubmitButton action={deleteDocumentAction} fields={{ id: doc.id }} title={`Delete “${doc.title}”?`} message="This document will be permanently removed and will no longer be available to its audience." confirmLabel="Delete document" />
                  </td>
                </tr>
              ))}
              {documents.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No documents uploaded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}