import PageHeader from "@/components/PageHeader";

export default function AdmissionsPage() {
  return (
    <main id="main">
      <PageHeader title="Admissions & Enquiries" description="Join the Lords Care family." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-lg border border-primary/20 bg-white p-6">
          <h2 className="text-lg font-bold text-primary">Admission Requirements</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-gray-700 space-y-1">
            <li>Birth Certificate (copy)</li>
            <li>Previous school report (if applicable)</li>
            <li>Passport photo</li>
            <li>Requirement details will be confirmed by the school office.</li>
          </ul>
          <p className="mt-6 text-sm text-gray-700">To enquire, please contact the school office using the details on our contact page.</p>
        </div>
      </div>
    </main>
  );
}