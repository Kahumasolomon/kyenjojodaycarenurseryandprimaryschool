import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import AdminPrintButton from "./AdminPrintButton";

export const dynamic = "force-dynamic";
export default async function AdminApplicationPage({params}:{params:{id:string}}){
  await requireAdmin();
  const application=await prisma.admissionApplication.findUnique({where:{id:params.id}});
  if(!application)notFound();
  const data=application.data as Record<string,string>;
  const settings=await getPublicSettings();
  const entries=Object.entries(data).filter(([,value])=>Boolean(value));
  return <main className="mx-auto max-w-4xl px-4 py-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/admin/learners?view=applications" className="text-sm font-semibold text-primary">← Back to pending applications</Link><AdminPrintButton applicationNo={application.applicationNo}/></div>
    <article id="admin-admission-print-document" className="mx-auto w-full bg-white p-6 shadow-sm sm:p-10 print:max-w-none print:p-0 print:shadow-none">
      <header className="border-b-2 border-slate-800 pb-4 text-center"><h1 className="text-xl font-bold uppercase">{settings.school_name}</h1><p className="text-sm">{settings.location} · {settings.phone}</p><h2 className="mt-4 text-lg font-bold">LEARNER ADMISSION APPLICATION</h2><p className="mt-1 font-semibold">{application.applicationNo}</p><p className="text-xs font-semibold text-amber-800">STATUS: {application.status} — TEMPORARY APPLICATION NUMBER ONLY</p></header>
      <div className="mt-5 flex items-start gap-5"><div className="grid min-w-0 flex-1 grid-cols-2 gap-3 text-sm">{entries.map(([key,value])=><p key={key} className="break-words"><span className="font-semibold">{key.replace(/([A-Z])/g," $1")}: </span>{value}</p>)}</div><img src={`/api/admissions/applications/photo?applicationNo=${encodeURIComponent(application.applicationNo)}`} alt="Learner passport photo" className="h-36 w-28 shrink-0 border bg-slate-50 object-cover"/></div>
      <div className="mt-8 grid grid-cols-2 gap-8 text-sm"><p className="border-b pb-8">Parent / guardian signature</p><p className="border-b pb-8">School verification / signature</p></div>
      <p className="mt-6 border-t pt-3 text-xs text-slate-600">Submitted {application.submittedAt.toLocaleString("en-UG",{timeZone:"Africa/Kampala"})} · Expires {application.expiresAt.toLocaleString("en-UG",{timeZone:"Africa/Kampala"})} · PDF version {application.pdfVersion}. Approval creates the official learner record and School Admission Number.</p>
    </article>
  </main>
}
