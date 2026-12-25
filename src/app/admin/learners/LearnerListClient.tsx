"use client";

import { useState } from "react";
import Link from "next/link";
import { createLearnerLoginAction } from "./actions";
import DeleteButton from "@/components/admin/DeleteButton";
import PrintModal from "@/components/admin/PrintModal";
import BulkActionBar from "@/components/admin/BulkActionBar";

export default function LearnerListClient({ learners, motto = "", schoolName = "School", logoPath = "/logo.png", location = "", phone = "", email = "" }: { learners: any[]; motto?: string; schoolName?: string; logoPath?: string; location?: string; phone?: string; email?: string }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleAll = () => {
    if (selectedIds.length === learners.length) setSelectedIds([]);
    else setSelectedIds(learners.map(l => l.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  return (
    <div className="w-full min-w-0 pb-24">
      {/* MOBILE VIEW */}
      <div className="md:hidden space-y-3">
        {learners.map((l) => (
          <div key={l.id} className={`min-w-0 bg-white rounded-xl shadow-sm border p-4 flex flex-col gap-3 transition ${selectedIds.includes(l.id) ? 'border-primary ring-1 ring-primary' : 'border-gray-200'}`}>
            <div className="flex min-w-0 items-center gap-3">
              <input type="checkbox" checked={selectedIds.includes(l.id)} onChange={() => toggleOne(l.id)} className="h-5 w-5 shrink-0 rounded border-gray-300 text-primary focus:ring-primary" />
              
              <Link href={`/admin/learners/${l.id}`} className="min-w-0 flex-1 flex items-center gap-3 hover:opacity-80 transition">
                {l.photoUrl ? (
                  <img src={l.photoUrl} alt="Learner" className="h-12 w-12 rounded-full object-cover border" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gray-100 border flex items-center justify-center text-xs text-gray-400">No Img</div>
                )}
                <div className="min-w-0">
                  <h3 className="break-words font-bold text-gray-800 text-base leading-tight">
                    {l.firstName} {l.lastName}
                    {l.medicalAlert && <span className="ml-2 text-red-500 font-bold" title={l.medicalAlert}>⚠️</span>}
                  </h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 break-words text-xs font-semibold text-primary">
                    {l.admissionNo} • {l.classLevel} {l.stream}
                    {l.boardingStatus === "BOARDER" && <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded text-[10px]">BOARDER</span>}
                    
                    {l.status === "SUSPENDED" && <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px]">SUSPENDED</span>}
                    {l.status === "TRANSFERRED" && <span className="bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded text-[10px]">TRANSFERRED</span>}
                    {l.status === "GRADUATED" && <span className="bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded text-[10px]">GRADUATED</span>}
                  </p>
                </div>
              </Link>
            </div>

            <details className="group">
              <summary className="flex min-h-11 list-none cursor-pointer items-center justify-between rounded bg-gray-50 p-2 text-xs font-semibold text-gray-500">
                <span>View Details & Actions</span>
                <svg className="w-4 h-4 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </summary>
              <div className="pt-3">
                <div className="bg-gray-50 rounded-lg p-2 flex flex-col gap-1 text-xs mb-3">
                  <span className="text-gray-500 font-medium">Login Status:</span>
                  {l.user ? (
                    <span className="break-all font-bold text-green-600">{l.user.email}</span>
                  ) : (
                    <form action={createLearnerLoginAction} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                      <input type="hidden" name="id" value={l.id} />
                      <input name="email" type="email" aria-label={`Login email for ${l.firstName} ${l.lastName}`} placeholder="Login email" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-xs" />
                      <input name="password" type="password" aria-label={`Temporary password for ${l.firstName} ${l.lastName}`} placeholder="Temporary password" required className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-xs" />
                      <button type="submit" className="min-h-11 rounded-lg bg-gray-800 px-3 text-xs font-semibold text-white hover:bg-gray-700">Create login</button>
                    </form>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/learners/${l.id}/edit`} className="min-h-11 flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Edit</Link>
                  <div className="flex-1 flex justify-center"><PrintModal title="Learner Form" type="filled" learner={l} buttonStyle="icon" motto={motto} schoolName={schoolName} logoPath={logoPath} location={location} phone={phone} email={email} /></div>
                  <Link href={`/admin/learners/${l.id}/id-card`} className="flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">ID Card</Link>
                  <Link href={`/reports/${l.id}`} className="flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Report</Link>
                  <div className="flex-1 flex justify-center"><DeleteButton id={l.id} /></div>
                </div>
              </div>
            </details>
          </div>
        ))}
      </div>

      {/* DESKTOP VIEW */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3 w-10">
                <input type="checkbox" checked={selectedIds.length === learners.length && learners.length > 0} onChange={toggleAll} className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary" />
              </th>
              <th className="px-4 py-3">Photo</th>
              <th className="px-4 py-3">Adm No</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Login Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {learners.map((l) => (
              <tr key={l.id} className={`hover:bg-gray-50 transition ${selectedIds.includes(l.id) ? 'bg-blue-50' : ''}`}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selectedIds.includes(l.id)} onChange={() => toggleOne(l.id)} className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary" />
                </td>
                
                <td className="px-4 py-2">
                  <Link href={`/admin/learners/${l.id}`}>
                    {l.photoUrl ? (
                      <img src={l.photoUrl} alt="Learner" className="h-9 w-9 rounded-full object-cover border hover:opacity-80 transition" />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-gray-100 border flex items-center justify-center text-[10px] text-gray-400 hover:bg-gray-200 transition">No Img</div>
                    )}
                  </Link>
                </td>

                <td className="px-4 py-3 font-bold text-primary">
                  <Link href={`/admin/learners/${l.id}`} className="hover:underline">{l.admissionNo}</Link>
                </td>

                <td className="px-4 py-3 font-medium text-gray-800">
                  <Link href={`/admin/learners/${l.id}`} className="hover:text-primary transition flex items-center gap-1">
                    {l.firstName} {l.lastName}
                    {l.medicalAlert && <span className="text-red-500 font-bold" title={l.medicalAlert}>⚠️</span>}
                  </Link>
                </td>

                <td className="px-4 py-3 text-gray-600 flex items-center gap-2">
                  {l.classLevel} {l.stream}
                  {l.boardingStatus === "BOARDER" && <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded text-[10px]">BOARDER</span>}
                  
                  {l.status === "SUSPENDED" && <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px]">SUSPENDED</span>}
                  {l.status === "TRANSFERRED" && <span className="bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded text-[10px]">TRANSFERRED</span>}
                  {l.status === "GRADUATED" && <span className="bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded text-[10px]">GRADUATED</span>}
                </td>
                <td className="px-4 py-3">
                  {l.user ? (
                    <span className="text-xs text-green-700 font-semibold bg-green-50 px-2 py-1 rounded-md border border-green-200">{l.user.email}</span>
                  ) : (
                    <form action={createLearnerLoginAction} className="flex gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      <input name="email" type="email" aria-label={`Login email for ${l.firstName} ${l.lastName}`} placeholder="Email" required className="min-h-10 w-32 rounded-lg border border-gray-300 px-2 py-1 text-xs" />
                      <input name="password" type="password" aria-label={`Temporary password for ${l.firstName} ${l.lastName}`} placeholder="Temporary password" required className="min-h-10 w-36 rounded-lg border border-gray-300 px-2 py-1 text-xs" />
                      <button type="submit" className="min-h-10 rounded-lg bg-gray-800 px-3 text-xs font-semibold text-white hover:bg-gray-700">Create</button>
                    </form>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 items-center">
                  <Link href={`/admin/learners/${l.id}/edit`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Edit</Link>
                  <div className="inline-block"><PrintModal title="Learner Form" type="filled" learner={l} buttonStyle="icon" motto={motto} schoolName={schoolName} logoPath={logoPath} location={location} phone={phone} email={email} /></div>
                  <Link href={`/admin/learners/${l.id}/id-card`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">ID Card</Link>
                  <Link href={`/reports/${l.id}`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Report</Link>
                  <div className="inline-block"><DeleteButton id={l.id} /></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BulkActionBar 
        selectedIds={selectedIds} 
        allLearners={learners} 
        clearSelection={() => setSelectedIds([])} 
      />
    </div>
  );
}