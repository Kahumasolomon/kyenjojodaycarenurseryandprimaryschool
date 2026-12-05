import PageHeader from "@/components/PageHeader";

export default function PTAPage() {
  return (
    <main id="main">
      <PageHeader title="Parents & Teachers Association (PTA)" description="Working together for the success of our learners." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-gray-700">PTA leadership profiles and upcoming activities will be published here.</p>
      </div>
    </main>
  );
}