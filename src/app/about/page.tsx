import PageHeader from "@/components/PageHeader";

export default function AboutPage() {
  return (
    <main id="main">
      <PageHeader title="About Our School" description="We Trust God For Success." />
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <section>
          <h2 className="text-xl font-bold text-primary">History</h2>
          <p className="mt-2 text-sm text-gray-700">History of the school will be supplied by the administration.</p>
        </section>
        <section>
          <h2 className="text-xl font-bold text-primary">Vision, Mission & Core Values</h2>
          <p className="mt-2 text-sm text-gray-700">Vision, mission, and core values to be supplied by the administration.</p>
        </section>
        <section>
          <h2 className="text-xl font-bold text-primary">Facilities</h2>
          <p className="mt-2 text-sm text-gray-700">Details about classrooms, library, and play areas to be supplied.</p>
        </section>
      </div>
    </main>
  );
}