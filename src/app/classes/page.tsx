import PageHeader from "@/components/PageHeader";

export default function ClassesPage() {
  return (
    <main id="main">
      <PageHeader title="Our Classes & Streams" description="Class streams and teacher assignments." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-gray-700">Class streams and assigned teachers will be published here once the academic year begins.</p>
      </div>
    </main>
  );
}