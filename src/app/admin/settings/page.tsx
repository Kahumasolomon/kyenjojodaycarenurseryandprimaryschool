import { requireAdmin } from "@/lib/session";
import { getAllSettings } from "@/lib/settings";
import SettingsForm from "./SettingsForm";

export default async function SettingsPage({ searchParams }: { searchParams?: { saved?: string } }) {
  await requireAdmin();
  const initialValues = await getAllSettings();
  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 px-3 py-5 sm:px-6 sm:py-8">
      <h1 className="break-words font-serif text-2xl font-bold text-primary">School settings</h1>
      <p className="mt-1 text-sm text-gray-600">
        Manage the school identity, contact details and the sections displayed on the public About Us page. Changes publish across the website after saving.
      </p>
      {searchParams?.saved === "1" && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">School settings saved successfully.</p>}
      <SettingsForm initialValues={initialValues} />
    </div>
  );
}
