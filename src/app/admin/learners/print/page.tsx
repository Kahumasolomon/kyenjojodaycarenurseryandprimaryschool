import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import PrintButton from "@/components/PrintButton";

export default async function PrintPage({
  searchParams,
}: {
  searchParams: { mode?: string; id?: string; q?: string; class?: string; sex?: string; fees?: string; att?: string; date?: string };
}) {
  await requireAdmin();

  const mode = searchParams.mode || "blank";

  // --- MODE 3: FILLED FORM ---
  if (mode === "filled" && searchParams.id) {
    const l = await prisma.learnerProfile.findUnique({ where: { id: searchParams.id } });
    if (!l) return <div className="p-10 text-center">Learner not found.</div>;

    return (
      <main className="min-h-screen bg-gray-100 flex flex-col items-center py-8">
        <div className="bg-white border border-blue-200 p-6 rounded-xl shadow-sm mb-6 max-w-4xl w-full mx-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-blue-900 font-bold text-lg">Ready to Download</h2>
              <p className="text-blue-700 text-sm mt-1">Click to download the filled admission form for {l.firstName}.</p>
            </div>
            <PrintButton filename={`Filled_Admission_${l.firstName}_${l.lastName}.pdf`} />
          </div>
        </div>

        <div id="printable-form" className="bg-white p-6 sm:p-12 shadow-xl max-w-4xl w-full text-sm mx-4">
          {/* HEADER */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-b-4 border-primary pb-4 mb-6 text-center sm:text-left gap-4">
            <img src="/logo.png" alt="Logo" className="h-24 w-auto object-contain" />
            <div className="text-center flex-1">
              <h1 className="text-xl sm:text-3xl font-serif font-bold text-primary uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
              <p className="text-[10px] sm:text-xs text-gray-600 mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
              <p className="text-xs sm:text-sm font-semibold text-accent-dark italic mt-1">"Education is an investment"</p>
              <h2 className="mt-3 text-base sm:text-lg font-bold border border-gray-400 inline-block px-4 py-1">LEARNER ADMISSION FORM</h2>
            </div>
            <div className="w-24 h-28 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
              {l.photoUrl ? <img src={l.photoUrl} className="w-full h-full object-cover" alt="Passport" /> : <span className="text-[10px] text-gray-400 text-center">Affix Passport<br/>Photo Here</span>}
            </div>
          </div>

          {/* FORM CONTENT (Filled) */}
          <div className="mb-4">
            <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">1. LEARNER BIO DATA</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Admission No:</span> <span className="border-b border-gray-500 flex-1 pb-1 font-bold">{l.admissionNo}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Class:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.classLevel} {l.stream}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">First Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.firstName}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Middle Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.middleName || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Last Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.lastName}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Date of Birth:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.dateOfBirth ? new Date(l.dateOfBirth).toLocaleDateString() : ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Sex:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.sex || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Nationality:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.nationality || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Religion:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.religion || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Bus Route:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.busRoute || ""}</span></div>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">2. LOCATION & ORIGIN</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">District:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.district || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Subcounty:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.subcounty || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Parish:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.parish || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Village:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.village || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">LC1 Chairperson:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.lc1Name || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">LC1 Contact:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.lc1Contact || ""}</span></div>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">3. HEALTH & SPECIAL NEEDS</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Known Sickness:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.sickness || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Allergies:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.allergies || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Special Needs:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.specialNeeds || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Blood Group:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.bloodGroup || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Emergency Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.emergencyName || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Emergency Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.emergencyPhone || ""}</span></div>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">4. PARENT / GUARDIAN DETAILS</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Father's Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.fatherName || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Father's Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.fatherPhone || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Father's Job:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.fatherOccupation || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Mother's Name:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.motherName || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Mother's Phone:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.motherPhone || ""}</span></div>
              <div className="flex items-end"><span className="w-32 text-xs font-semibold text-gray-700">Mother's Job:</span> <span className="border-b border-gray-500 flex-1 pb-1">{l.motherOccupation || ""}</span></div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // --- MODE 2: FILTERED LIST ---
  if (mode === "list") {
    const query = searchParams.q || "";
    const cls = searchParams.class || "";
    const sex = searchParams.sex || "";
    const fees = searchParams.fees || "";

    const where: any = {};
    if (query) where.OR = [{ firstName: { contains: query, mode: "insensitive" } }, { lastName: { contains: query, mode: "insensitive" } }, { admissionNo: { contains: query, mode: "insensitive" } }];
    if (cls) where.classLevel = cls;
    if (sex) where.sex = sex;

    let learners = await prisma.learnerProfile.findMany({
      where,
      include: { invoices: { include: { payments: true } } },
      orderBy: { firstName: "asc" },
    });

    if (fees === "cleared") learners = learners.filter(l => l.invoices.reduce((s, i) => s + i.amount, 0) > 0 && l.invoices.reduce((s, i) => s + i.amount, 0) <= l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0));
    if (fees === "owing") learners = learners.filter(l => l.invoices.reduce((s, i) => s + i.amount, 0) > l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0));

    return (
      <main className="min-h-screen bg-gray-100 flex flex-col items-center py-8">
        <div className="bg-white border border-blue-200 p-6 rounded-xl shadow-sm mb-6 max-w-4xl w-full mx-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-blue-900 font-bold text-lg">Ready to Download</h2>
              <p className="text-blue-700 text-sm mt-1">Click to download the filtered learner list.</p>
            </div>
            <PrintButton filename="Filtered_Learners_List.pdf" />
          </div>
        </div>

        <div id="printable-form" className="bg-white p-6 sm:p-12 shadow-xl max-w-4xl w-full text-sm mx-4">
          <div className="text-center mb-6">
            <img src="/logo.png" alt="Logo" className="h-16 mx-auto mb-2" />
            <h1 className="text-2xl font-serif font-bold text-primary uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
            <h2 className="text-lg font-bold border-b-2 border-gray-400 pb-2 mb-4">Filtered Learner List</h2>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-gray-400 px-3 py-2">Adm No</th>
                <th className="border border-gray-400 px-3 py-2">Name</th>
                <th className="border border-gray-400 px-3 py-2">Class</th>
                <th className="border border-gray-400 px-3 py-2">Sex</th>
                <th className="border border-gray-400 px-3 py-2">Fee Balance</th>
              </tr>
            </thead>
            <tbody>
              {learners.map(l => {
                const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
                const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
                const bal = billed - paid;
                return (
                  <tr key={l.id}>
                    <td className="border border-gray-400 px-3 py-1">{l.admissionNo}</td>
                    <td className="border border-gray-400 px-3 py-1">{l.firstName} {l.lastName}</td>
                    <td className="border border-gray-400 px-3 py-1">{l.classLevel}</td>
                    <td className="border border-gray-400 px-3 py-1">{l.sex || "-"}</td>
                    <td className="border border-gray-400 px-3 py-1">{bal > 0 ? `${bal.toLocaleString()} UGX` : "Cleared"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    );
  }

  // --- MODE 1: BLANK FORM (Default) ---
  return (
    <main className="min-h-screen bg-gray-100 flex flex-col items-center py-8">
      <div className="bg-white border border-blue-200 p-6 rounded-xl shadow-sm mb-6 max-w-4xl w-full mx-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-blue-900 font-bold text-lg">Ready to Download</h2>
            <p className="text-blue-700 text-sm mt-1">Click to download a blank admission form.</p>
          </div>
          <PrintButton filename="Blank_Admission_Form.pdf" />
        </div>
      </div>

      <div id="printable-form" className="bg-white p-6 sm:p-12 shadow-xl max-w-4xl w-full text-sm mx-4">
        <div className="text-center mb-6">
          <img src="/logo.png" alt="Logo" className="h-16 mx-auto mb-2" />
          <h1 className="text-2xl font-serif font-bold text-primary uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
          <h2 className="text-lg font-bold border border-gray-400 inline-block px-4 py-1 mt-2">BLANK LEARNER ADMISSION FORM</h2>
        </div>
        
        {/* SECTIONS (Just like before) */}
        <div className="mb-4">
          <h3 className="font-bold bg-gray-100 p-1.5 border border-gray-300 mb-3">1. LEARNER BIO DATA</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Admission No:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Class:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">First Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Middle Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Last Name:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Date of Birth:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Sex:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
            <div className="flex items-end"><span className="w-32 text-xs font-semibold">Nationality:</span> <span className="border-b border-gray-500 flex-1 pb-1"></span></div>
          </div>
        </div>
      </div>
    </main>
  );
}