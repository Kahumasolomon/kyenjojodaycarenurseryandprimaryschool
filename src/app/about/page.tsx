import PageHeader from "@/components/PageHeader";

export default function AboutPage() {
  return (
    <main id="main">
      <PageHeader title="About Our School" description="We Trust God For Success." />
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-7 sm:px-6 sm:py-10">
        <section>
          <h2 className="break-words text-xl font-bold text-primary">History</h2>
          <p className="mt-2 text-sm text-gray-700">History of the school will be supplied by the administration.</p>
        </section>
        <section>
          <h2 className="break-words text-xl font-bold text-primary">Vision, Mission & Core Values</h2>
          <p className="mt-2 text-sm text-gray-700">Vision, mission, and core values to be supplied by the administration.</p>
        </section>
        <section>
          <h2 className="break-words text-xl font-bold text-primary">Facilities</h2>
          <p className="mt-2 text-sm text-gray-700">Details about classrooms, library, and play areas to be supplied.</p>
        </section>
      </div>
    </main>
  );
}