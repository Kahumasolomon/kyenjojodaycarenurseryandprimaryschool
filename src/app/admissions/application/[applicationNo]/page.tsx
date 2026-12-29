import Link from "next/link";
import { notFound } from "next/navigation";
import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function ApplicationPrintPage({ params, searchParams }: { params: { applicationNo: string }; searchParams: { key?: string } }) {
  const application = await prisma.admissionApplication.findUnique({ where: { applicationNo: params.applicationNo } });
  const key = searchParams.key || "";
  const digest = createHash("sha256").update(key).digest("hex");
  if (!application || application.status !== "PENDING" || application.expiresAt <= new Date() || application.accessTokenHash !== digest) notFound();
  const data = application.data as Record<string,string>;
  const settings = await getPublicSettings();
  const rows = ([
    ["First name",data.firstName],["Middle name",data.middleName],["Last name",data.lastName],["Sex",data.sex],["Date of birth",data.dateOfBirth],
    ["Religion",data.religion],["Nationality",data.nationality],["Class",data.classLevel],["Stream",data.stream],["Boarding",data.boardingStatus === "BOARDER" ? "Boarder" : "Day scholar"],["Bus route",data.busRoute],["House / team",data.house],
    ["Country",data.country],["District",data.district],["Subcounty / town council",data.subcounty],["Parish",data.parish],["Village",data.village],["LC1 chairperson",data.lc1Name],["LC1 contact",data.lc1Contact],
    ["Father / guardian",data.fatherName],["Father phone",data.fatherPhone],["Father occupation",data.fatherOccupation],["Mother / guardian",data.motherName],["Mother phone",data.motherPhone],["Mother occupation",data.motherOccupation],
    ["Emergency contact",data.emergencyName],["Emergency phone",data.emergencyPhone],["Medical alert",data.medicalAlert],["Can go home alone",data.canGoHomeAlone === "true" ? "Yes" : "No"],["Known sickness",data.sickness],["Allergies",data.allergies],["Special needs",data.specialNeeds],["Blood group",data.bloodGroup],
    ["Previous school",data.previousSchool],["Last class",data.lastClass],["Reason for transfer",data.reasonForTransfer],
  ] as [string,string][]).filter((row)=>Boolean(row[1]));
  return <main className="min-h-screen bg-slate-100 px-3 py-6 sm:px-6">
    <div className="mx-auto mb-4 max-w-4xl rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950 print:hidden"><p className="font-semibold">Keep your private edit code safe</p><p className="mt-1">Temporary application number: <strong>{application.applicationNo}</strong></p><p className="mt-1 break-all">Private access code: <strong>{key}</strong></p><p className="mt-1 text-xs">Save this page or keep the access code somewhere private. You need both details to edit your pending application. Do not share the code with anyone.</p></div>
    <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
      <div><p className="text-sm font-semibold text-slate-900">Application saved</p><p className="text-xs text-slate-600">Temporary number: {application.applicationNo}</p></div>
      <div className="flex flex-wrap gap-2"><Link href={`/admissions?applicationNo=${application.applicationNo}&key=${encodeURIComponent(key)}`} className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold">Edit application</Link><PrintButton /></div>
    </div>
    <article id="admission-print-document" className="mx-auto max-w-4xl bg-white p-6 shadow-sm sm:p-10 print:max-w-none print:p-0 print:shadow-none">
      <div className="border-b-2 border-slate-800 pb-4 text-center">
        <h1 className="text-xl font-bold uppercase">{settings.school_name || "Kyenjojo Daycare Nursery and Primary School"}</h1>
        <p className="mt-1 text-sm">{settings.location || "Kyenjojo, Uganda"}</p><p className="text-sm">{settings.phone || ""}</p>
        <h2 className="mt-4 text-lg font-bold tracking-wide">LEARNER ADMISSION APPLICATION</h2>
        <p className="mt-1 text-sm font-semibold">TEMPORARY APPLICATION NUMBER: {application.applicationNo}</p>
        <p className="text-xs text-amber-800">STATUS: WAITING FOR SCHOOL VERIFICATION — NOT AN OFFICIAL SCHOOL ID</p>{application.pdfVersion > 1 && <p className="mt-1 text-xs font-semibold text-red-700">UPDATED APPLICATION — ALL EARLIER PRINTED VERSIONS ARE OUTDATED</p>}
      </div>
      <div className="mt-5 flex items-start gap-5"><div className="min-w-0 flex-1"><h3 className="mb-2 font-bold">Learner details</h3><div className="grid grid-cols-2 gap-x-5 gap-y-2 text-sm">{rows.slice(0,19).map(([label,value])=><p key={label}><span className="font-semibold">{label}: </span>{value}</p>)}</div></div><img src={`/api/admissions/applications/photo?applicationNo=${encodeURIComponent(application.applicationNo)}&key=${encodeURIComponent(key)}`} alt="Learner passport photo" className="h-36 w-28 border object-cover"/></div>
      <div className="mt-6 border-t pt-4"><h3 className="mb-2 font-bold">Guardian, health and previous school details</h3><div className="grid grid-cols-2 gap-x-5 gap-y-2 text-sm">{rows.slice(19).map(([label,value])=><p key={label}><span className="font-semibold">{label}: </span>{value}</p>)}</div></div>
      <div className="mt-8 grid grid-cols-2 gap-8 text-sm"><div><p className="mb-8 border-b border-slate-500 pb-1">Parent / guardian signature</p><p>Date: __________________</p></div><div><p className="mb-8 border-b border-slate-500 pb-1">School verification / signature</p><p>Date: __________________</p></div></div>
      <div className="mt-6 border-t pt-3 text-xs leading-relaxed text-slate-600"><p>Bring this printed application and supporting documents to the school office within five days of submission. Admission is subject to school verification and approval. This temporary number does not reserve an official School ID or confirm admission.</p><div className="mt-3 rounded border border-slate-400 p-2 text-slate-900"><p className="font-bold uppercase">Keep these details to return and edit your pending application</p><p className="mt-1">Temporary application number: <strong className="break-all">{application.applicationNo}</strong></p><p className="mt-1">Private access code: <strong className="break-all">{key}</strong></p><p className="mt-1 text-[10px]">Keep this document private. Anyone with both details may be able to view and edit this application.</p></div><p className="mt-2">Submitted: {application.submittedAt.toLocaleString("en-UG",{timeZone:"Africa/Kampala"})} · Expires: {application.expiresAt.toLocaleString("en-UG",{timeZone:"Africa/Kampala"})} · PDF version: {application.pdfVersion}</p></div>
    </article>
  </main>;
}
