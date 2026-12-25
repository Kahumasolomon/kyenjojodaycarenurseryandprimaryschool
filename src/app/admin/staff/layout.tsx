export default function AdminStaffLayout({ children }: { children: React.ReactNode }) {
  // The school-wide AdminShell already provides the primary navigation.
  // Keep this route group free of a second, page-specific navigation bar.
  return <>{children}</>;
}
