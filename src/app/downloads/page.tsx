import PageHeader from "@/components/PageHeader";

export default function DownloadsPage() {
  return (
    <main id="main">
      <PageHeader title="Downloads" description="Public documents, forms, and resources." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-gray-700">Downloadable school documents (e.g., admission forms, prospectus) will be listed here.</p>
      </div>
    </main>
  );
}