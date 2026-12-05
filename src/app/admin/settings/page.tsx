import { requireAdmin } from "@/lib/session";
import { getAllSettings } from "@/lib/settings";
import SettingsForm from "./SettingsForm";

export default async function SettingsPage() {
  await requireAdmin();
  const initialValues = await getAllSettings();

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-2xl font-bold text-primary">School settings</h1>
      <p className="mt-1 text-sm text-gray-600">
        Anything you enter here appears on the public website. Empty fields fall back to a clearly labelled placeholder.
      </p>
      <SettingsForm initialValues={initialValues} />
    </div>
  );
}