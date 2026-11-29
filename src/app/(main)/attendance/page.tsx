// 근태 관리 화면을 가져옵니다.
import { AttendancePage } from '@/features/attendance/AttendancePage';

// /attendance 주소: 근태 관리입니다(?month=YYYY-MM&company=번호).
export default async function Page({ searchParams }: { searchParams: Promise<{ company?: string; month?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { company, month } = await searchParams;
  // 화면을 그립니다.
  return <AttendancePage company={company} month={month} />;
}
