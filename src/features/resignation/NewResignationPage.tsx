// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 근로자 선택 목록 함수를 가져옵니다.
import { listEmployeeOptions } from '@/features/employees/queries';
// 신고서 작성 폼을 가져옵니다.
import { ReportForm } from '@/shared/report/ReportForm';

// 퇴사신고서 작성 화면입니다(?employee= 로 근로자를 미리 선택).
export async function NewResignationPage({ employee }: { employee?: string }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 관리자는 소속 회사가 없어 신고를 제출할 수 없습니다.
  if (session.isAdmin) return <div className="notice">신고서는 회원사 담당자 계정으로 작성합니다.</div>;
  // 우리 회사 근로자 목록을 가져옵니다.
  const employees = await listEmployeeOptions(session.profile.company_id);
  // 퇴사신고 폼을 그립니다.
  return (
    <ReportForm
      type="퇴사"
      companyName={session.companyName}
      submitter={{ name: session.profile.name, email: session.profile.email, phone: session.profile.phone }}
      employees={employees}
      initialEmployeeId={employee ? Number(employee) : null}
      listHref="/resignation"
    />
  );
}
