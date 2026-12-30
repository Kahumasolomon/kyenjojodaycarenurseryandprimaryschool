import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const settings = await getPublicSettings();
  const sections = settings.about_sections.filter((section) => section.title.trim() && section.content.trim());
  return (
    <main id="main">
      <PageHeader title={`About ${settings.school_name}`} description={settings.motto || "Learn more about our school, our purpose and our approach to education."} />
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-7 sm:px-6 sm:py-10">
        {sections.length ? sections.map((section) => (
          <section key={section.id} className="min-w-0 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="break-words text-xl font-bold text-primary">{section.title}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">{section.content}</p>
          </section>
        )) : (
          <p className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
            Our school profile is being prepared. Please check back for updated information.
          </p>
        )}
      </div>
    </main>
  );
}
