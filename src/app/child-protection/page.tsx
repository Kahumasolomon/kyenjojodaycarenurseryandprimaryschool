import PageHeader from "@/components/PageHeader";

export default function ChildProtectionPage() {
  return (
    <main id="main">
      <PageHeader title="Child Protection Policy" description="Our commitment to safeguarding every learner." />
      <div className="mx-auto w-full max-w-4xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        <p className="text-sm text-gray-700">The official school child protection and safeguarding policy will be published here.</p>
      </div>
    </main>
  );
}