import PageHeader from "@/components/PageHeader";

export default function ClassesPage() {
  return (
    <main id="main">
      <PageHeader title="Our Classes & Streams" description="Class streams and teacher assignments." />
      <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
        <p className="break-words text-sm leading-relaxed text-gray-700">Class streams and assigned teachers will be published here once the academic year begins.</p>
      </div>
    </main>
  );
}