import PageHeader from "@/components/PageHeader";

export default function ChildProtectionPage() {
  return (
    <main id="main">
      <PageHeader title="Child Protection Policy" description="Our commitment to safeguarding every learner." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm text-gray-700">The official school child protection and safeguarding policy will be published here.</p>
      </div>
    </main>
  );
}