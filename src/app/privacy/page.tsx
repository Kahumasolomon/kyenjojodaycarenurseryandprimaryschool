import PageHeader from "@/components/PageHeader";

export default function PrivacyPage() {
  return (
    <main id="main">
      <PageHeader title="Privacy Notice" description="How we handle and protect your data." />
      <div className="mx-auto w-full max-w-4xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        <p className="text-sm text-gray-700">
          The official school privacy policy, aligned with Uganda&apos;s Data Protection and Privacy Act, will be published here.
        </p>
      </div>
    </main>
  );
}