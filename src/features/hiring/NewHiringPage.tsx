// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 신고서 작성 폼을 가져옵니다.
import { ReportForm } from '@/shared/report/ReportForm';

// 입사신고서 작성 화면입니다.
export async function NewHiringPage() {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 관리자는 소속 회사가 없어 신고를 제출할 수 없습니다.
  if (session.isAdmin) return <div className="notice">신고서는 회원사 담당자 계정으로 작성합니다.</div>;
  // 입사신고 폼을 그립니다.
  return (
    <ReportForm
      type="입사"
      companyName={session.companyName}
      submitter={{ name: session.profile.name, email: session.profile.email, phone: session.profile.phone }}
      listHref="/hiring"
    />
  );
}
