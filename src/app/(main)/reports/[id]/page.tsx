// 찾을 수 없음 화면으로 보내는 함수를 가져옵니다.
import { notFound } from 'next/navigation';
// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 신고서 조회 함수를 가져옵니다.
import { getReport } from '@/shared/report/queries';
// 신고서 상세 컴포넌트를 가져옵니다.
import { ReportDetail } from '@/shared/report/ReportDetail';

// 신고서 상세 화면(/reports/123)입니다.
export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  // 주소의 번호를 읽습니다.
  const { id } = await params;
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 신고서를 조회합니다(권한 없으면 null).
  const record = await getReport(Number(id));
  // 없으면 404 화면입니다.
  if (!record) notFound();
  // 상세 화면을 그립니다.
  return <ReportDetail record={record} isAdmin={session.isAdmin} />;
}
