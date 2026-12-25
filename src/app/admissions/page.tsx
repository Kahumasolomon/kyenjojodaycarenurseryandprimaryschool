import PageHeader from "@/components/PageHeader";

export default function AdmissionsPage() {
  return (
    <main id="main">
      <PageHeader title="Admissions & Enquiries" description="Join the Lords Care family." />
      <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="rounded-xl border border-primary/20 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-primary">Admission Requirements</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
            <li>Birth Certificate (copy)</li>
            <li>Previous school report (if applicable)</li>
            <li>Passport photo</li>
            <li>Requirement details will be confirmed by the school office.</li>
          </ul>
          <p className="mt-5 text-sm leading-relaxed text-gray-700">To enquire, please contact the school office using the details on our contact page.</p>
        </div>
      </div>
    </main>
  );
}