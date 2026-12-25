import { requireAdmin } from "@/lib/session";
import { getPublicSettings, OFFICIAL_REPORT_MOTTO } from "@/lib/settings";
import PrintButton from "@/components/PrintButton";
import Link from "next/link";

export default async function BlankReportPage() {
  await requireAdmin();
  const settings = await getPublicSettings();

  return (
    <main className="min-h-screen bg-gray-100 py-5 sm:py-10 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-3 sm:px-4 print:hidden">
        <Link href="/reports" className="text-sm font-semibold text-primary underline">&larr; Back to Reports</Link>
        <PrintButton />
      </div>

      <div className="mx-auto w-full max-w-4xl min-w-0 bg-white p-4 shadow-lg sm:p-10 print:max-w-none print:p-0 print:shadow-none">
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 border-b-4 border-primary pb-4 text-center sm:justify-between print:flex-nowrap">
          <div className="w-24">
            {settings.logo_path ? (
              <img src={settings.logo_path} alt="Logo" className="h-20 w-20 object-contain mx-auto" />
            ) : (
              <div className="h-20 w-20 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl mx-auto print:border print:border-black">
                LC
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="break-words text-2xl font-serif font-bold text-primary uppercase sm:text-3xl">{settings.school_name}</h1>
            <p className="text-sm text-gray-600 mt-1">{settings.location} | {settings.phone}</p>
            <p className="text-sm font-semibold text-accent-dark italic mt-1">&quot;{OFFICIAL_REPORT_MOTTO}&quot;</p>
          </div>
          <div className="w-24"></div>
        </div>

        <div className="text-center mb-6">
          <h2 className="text-xl font-bold bg-primary/10 text-primary py-2 rounded print:border print:border-black print:bg-transparent print:text-black">
            TERMLY REPORT CARD (BLANK TEMPLATE)
          </h2>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 print:grid-cols-2">
          <div className="space-y-1">
            <p><span className="font-semibold text-gray-600">Learner Name:</span> <span className="font-bold text-lg border-b border-dashed border-gray-400 inline-block w-48">&nbsp;</span></p>
            <p><span className="font-semibold text-gray-600">Admission No:</span> <span className="border-b border-dashed border-gray-400 inline-block w-32">&nbsp;</span></p>
          </div>
          <div className="space-y-1 text-left sm:text-right">
            <p><span className="font-semibold text-gray-600">Class:</span> <span className="border-b border-dashed border-gray-400 inline-block w-24">&nbsp;</span></p>
            <p><span className="font-semibold text-gray-600">Date of Birth:</span> <span className="border-b border-dashed border-gray-400 inline-block w-24">&nbsp;</span></p>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-primary border-b border-gray-300 pb-1 mb-3">Academic Performance</h3>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100 print:bg-gray-200">
                <th className="border border-gray-300 px-3 py-2 text-left">Subject</th>
                <th className="border border-gray-300 px-3 py-2 text-center w-24">Score</th>
                <th className="border border-gray-300 px-3 py-2 text-left w-32">Grade</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5].map((i) => (
                <tr key={i}>
                  <td className="border border-gray-300 px-3 py-3"></td>
                  <td className="border border-gray-300 px-3 py-3"></td>
                  <td className="border border-gray-300 px-3 py-3"></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-12 space-y-8 text-sm">
          <div>
            <p className="font-semibold text-gray-600 mb-2">Class Teacher&apos;s Comment:</p>
            <div className="border-b border-gray-400 pb-2 h-10 w-full border-dashed"></div>
          </div>
          <div>
            <p className="font-semibold text-gray-600 mb-2">Head Teacher&apos;s Comment:</p>
            <div className="border-b border-gray-400 pb-2 h-10 w-full border-dashed"></div>
          </div>
          
          <div className="flex flex-wrap justify-between gap-6 items-end pt-8 print:flex-nowrap">
            <div className="text-center">
              <div className="w-36 sm:w-48 border-t border-gray-500 mb-1"></div>
              <p className="font-semibold text-gray-700">Class Teacher&apos;s Signature</p>
            </div>
            <div className="text-center">
              <div className="w-48 border-t border-gray-500 mb-1"></div>
              <p className="font-semibold text-gray-700">Head Teacher&apos;s Signature / Stamp</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}