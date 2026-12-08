"use client";

import { useState } from "react";
import Link from "next/link";
// FIXED: Using absolute path for PrintModal
import PrintModal from "@/components/admin/PrintModal";

export default function LearnerProfileClient({ learner, userRole }: { learner: any, userRole: string }) {
  const [activeTab, setActiveTab] = useState("overview");
  const isAdmin = userRole === "ADMIN";

  // Calculate Fee Balance
  const totalBilled = learner.invoices.reduce((sum: number, inv: any) => sum + inv.amount, 0);
  const totalPaid = learner.invoices.reduce((sum: number, inv: any) => sum + inv.payments.reduce((s: number, p: any) => s + p.amount, 0), 0);
  const balance = totalBilled - totalPaid;

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "academics", label: "Academics" },
    { id: "attendance", label: "Attendance" },
    { id: "discipline", label: "Discipline" },
  ];

  // Only Admin can see Finance and Parents tabs
  if (isAdmin) {
    tabs.push({ id: "finance", label: "Finance" });
    tabs.push({ id: "parents", label: "Parents" });
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* HEADER SECTION */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-primary p-6 text-white flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-24 h-24 sm:w-32 sm:h-32 bg-white rounded-lg overflow-hidden shrink-0 border-4 border-white/20">
            {learner.photoUrl ? (
              <img src={learner.photoUrl} alt="Photo" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-xs text-center">No Photo</div>
            )}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-bold">{learner.firstName} {learner.lastName}</h1>
            <p className="text-blue-100 mt-1">{learner.admissionNo} • {learner.classLevel} {learner.stream}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
              <span className="bg-white/20 px-2 py-1 rounded text-xs">{learner.status}</span>
              <span className="bg-white/20 px-2 py-1 rounded text-xs">{learner.boardingStatus === "BOARDER" ? "Boarder" : "Day Scholar"}</span>
              {learner.medicalAlert && <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold animate-pulse">⚠️ {learner.medicalAlert}</span>}
            </div>
          </div>
          
          {/* QUICK ACTIONS (Admin Only) */}
          {isAdmin && (
            <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
              <Link href={`/admin/learners/${learner.id}/edit`} className="bg-white text-primary px-4 py-2 rounded font-bold text-sm text-center hover:bg-gray-100 transition shadow-sm">
                Edit Profile
              </Link>
              <PrintModal title="Learner Form" type="filled" learner={learner} buttonText="Print Form" />
              <Link href={`/admin/learners/${learner.id}/id-card`} className="bg-black/30 text-white px-4 py-2 rounded font-bold text-sm text-center hover:bg-black/50 transition">
                View ID Card
              </Link>
            </div>
          )}
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex overflow-x-auto border-b border-gray-200 bg-gray-50 hide-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 text-sm font-bold whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab.id ? "border-primary text-primary bg-white" : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB CONTENT */}
      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 min-h-[300px]">
        
        {/* 1. OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold text-gray-800 border-b pb-2 mb-3">Personal Info</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><strong>Date of Birth:</strong> {learner.dateOfBirth ? new Date(learner.dateOfBirth).toLocaleDateString() : "-"}</li>
                <li><strong>Sex:</strong> {learner.sex || "-"}</li>
                <li><strong>Religion:</strong> {learner.religion || "-"}</li>
                <li><strong>Nationality:</strong> {learner.nationality || "-"}</li>
                <li><strong>House/Team:</strong> {learner.house || "-"}</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 border-b pb-2 mb-3">Health & Emergency</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><strong>Blood Group:</strong> {learner.bloodGroup || "-"}</li>
                <li><strong>Known Sickness:</strong> {learner.sickness || "None"}</li>
                <li><strong>Allergies:</strong> {learner.allergies || "None"}</li>
                <li><strong>Emergency Contact:</strong> {learner.emergencyName || "-"} ({learner.emergencyPhone || "-"})</li>
              </ul>
            </div>
          </div>
        )}

        {/* 2. ACADEMICS */}
        {activeTab === "academics" && (
          <div>
            <h3 className="font-bold text-gray-800 mb-4">Recent Grades</h3>
            <div className="overflow-x-auto rounded border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-4 py-2">Subject</th>
                    <th className="px-4 py-2">Exam</th>
                    <th className="px-4 py-2">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {learner.marks.map((mark: any) => (
                    <tr key={mark.id}>
                      <td className="px-4 py-2 font-medium">{mark.subject.name}</td>
                      <td className="px-4 py-2 text-gray-500">{mark.exam.name} ({mark.exam.term})</td>
                      <td className="px-4 py-2 font-bold text-primary">{mark.score}/100</td>
                    </tr>
                  ))}
                  {learner.marks.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500 italic">No grades recorded yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. ATTENDANCE */}
        {activeTab === "attendance" && (
          <div>
            <h3 className="font-bold text-gray-800 mb-4">Recent Attendance</h3>
            <ul className="space-y-2">
              {learner.attendances.map((att: any) => (
                <li key={att.id} className="flex justify-between items-center p-3 bg-gray-50 rounded border text-sm">
                  <span className="font-medium text-gray-700">{new Date(att.date).toLocaleDateString()}</span>
                  <span className={`font-bold px-3 py-1 rounded-md text-xs ${
                    att.status === "PRESENT" ? "bg-green-100 text-green-700" :
                    att.status === "ABSENT" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"
                  }`}>
                    {att.status}
                  </span>
                </li>
              ))}
              {learner.attendances.length === 0 && <p className="text-gray-500 text-sm italic">No attendance records found.</p>}
            </ul>
          </div>
        )}

        {/* 4. DISCIPLINE */}
        {activeTab === "discipline" && (
          <div>
            <h3 className="font-bold text-gray-800 mb-4">Discipline Log</h3>
            <div className="space-y-3">
              {learner.disciplines.map((log: any) => (
                <div key={log.id} className="p-4 border-l-4 border-red-500 bg-red-50 text-sm rounded-r-lg">
                  <p className="font-bold text-red-800 text-base">{log.incident}</p>
                  <p className="text-gray-700 mt-1"><strong>Action Taken:</strong> {log.actionTaken}</p>
                  <p className="text-xs text-gray-500 mt-2">Reported by {log.reportedBy} on {new Date(log.date).toLocaleDateString()}</p>
                </div>
              ))}
              {learner.disciplines.length === 0 && <p className="text-gray-500 text-sm italic">No discipline incidents recorded. Excellent behavior!</p>}
            </div>
          </div>
        )}

        {/* 5. FINANCE (Admin Only) */}
        {activeTab === "finance" && isAdmin && (
          <div>
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg mb-6 border">
              <div>
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Current Balance</p>
                <p className={`text-3xl font-bold ${balance > 0 ? "text-red-600" : "text-green-600"}`}>
                  {balance > 0 ? `${balance.toLocaleString()} UGX` : "Cleared"}
                </p>
              </div>
            </div>
            <h3 className="font-bold text-gray-800 mb-3">Invoices</h3>
            <ul className="space-y-2 text-sm">
              {learner.invoices.map((inv: any) => (
                <li key={inv.id} className="flex justify-between p-3 bg-white border rounded">
                  <span className="font-medium">{inv.term}</span>
                  <span className="font-bold text-primary">{inv.amount.toLocaleString()} UGX</span>
                </li>
              ))}
              {learner.invoices.length === 0 && <p className="text-gray-500 italic">No invoices generated.</p>}
            </ul>
          </div>
        )}

        {/* 6. PARENTS (Admin Only) */}
        {activeTab === "parents" && isAdmin && (
          <div>
            <h3 className="font-bold text-gray-800 mb-4">Linked Guardians</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {learner.guardians.map((link: any) => (
                <div key={link.guardian.id} className="p-4 border rounded-lg bg-gray-50">
                  <p className="font-bold text-primary text-lg">{link.guardian.user?.name || "Unknown Name"}</p>
                  <p className="text-sm text-gray-600">{link.guardian.relationship || "Guardian"}</p>
                  <p className="text-sm font-mono mt-2 bg-white px-2 py-1 rounded border inline-block">{link.guardian.phone || "No Phone"}</p>
                </div>
              ))}
              {learner.guardians.length === 0 && <p className="text-gray-500 text-sm italic">No guardians linked.</p>}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}