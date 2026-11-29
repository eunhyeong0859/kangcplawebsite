// 근로조건 변경신고 작성 화면을 가져옵니다.
import { ChangeReportPage } from '@/features/employees/ChangeReportPage';

// /employees/change 주소: 근로조건 변경신고 작성입니다.
export default async function Page({ searchParams }: { searchParams: Promise<{ employee?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { employee } = await searchParams;
  // 작성 화면을 그립니다.
  return <ChangeReportPage employee={employee} />;
}
