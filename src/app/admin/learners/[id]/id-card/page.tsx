import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import { generateQRCode } from "@/lib/qr";
import PrintButton from "@/components/PrintButton";
import Link from "next/link";

export default async function LearnerIDCardPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  
  const learner = await prisma.learnerProfile.findUnique({ where: { id: params.id } });
  if (!learner) notFound();

  const settings = await getPublicSettings();
  const qrDataUrl = await generateQRCode(learner.qrToken);

  return (
    <main className="min-h-screen bg-gray-100 py-10 flex flex-col items-center print:bg-white print:py-0">
      <div className="w-full max-w-md px-4 mb-4 flex justify-between items-center print:hidden">
        <Link href="/admin/learners" className="text-sm font-semibold text-primary underline">&larr; Back</Link>
        <PrintButton />
      </div>

      {/* ID Card Container - Credit Card Size Ratio */}
      <div className="bg-white rounded-xl shadow-xl overflow-hidden w-[340px] border border-gray-200 print:shadow-none print:border-gray-400">
        
        {/* Header */}
        <div className="bg-primary text-white p-3 text-center">
          <h1 className="text-sm font-bold leading-tight uppercase">{settings.school_name}</h1>
          <p className="text-[9px] text-accent-light">{settings.location}</p>
        </div>

        {/* Body */}
        <div className="p-4 flex gap-4 items-center">
          <div className="w-20 h-24 bg-gray-200 rounded-md border border-gray-300 flex items-center justify-center text-gray-400 text-xs text-center">
            Learner<br/>Photo
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-800 leading-tight uppercase">
              {learner.firstName}<br/>{learner.lastName}
            </h2>
            <p className="text-xs text-gray-600 mt-1"><span className="font-semibold">Class:</span> {learner.classLevel} {learner.stream}</p>
            <p className="text-xs text-gray-600"><span className="font-semibold">Adm No:</span> {learner.admissionNo}</p>
          </div>
        </div>

        {/* QR Code Footer */}
        <div className="bg-gray-50 border-t border-gray-200 p-3 flex items-center justify-between">
          <div className="text-[9px] text-gray-500 w-32 leading-tight">
            This card is property of the school. If found, please return to the office.
          </div>
          <img src={qrDataUrl} alt="QR Code" className="w-16 h-16" />
        </div>
      </div>

      <p className="mt-6 text-sm text-gray-500 print:hidden text-center max-w-xs">
        Tip: Use your browser&apos;s print settings to adjust the scale if needed.
      </p>
    </main>
  );
}