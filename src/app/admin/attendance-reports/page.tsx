import AttendanceReportsPage from "../../teacher/attendance-reports/page";

export const dynamic = "force-dynamic";

type SearchParams = {
  date?: string;
  report?: string;
  classLevel?: string;
  subjectId?: string;
  stream?: string;
};

export default async function AdminAttendanceReportsPage({ searchParams }: { searchParams: SearchParams }) {
  return <AttendanceReportsPage searchParams={searchParams} />;
}
