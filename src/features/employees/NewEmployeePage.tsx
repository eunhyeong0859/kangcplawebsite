// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 회원사 목록 함수를 가져옵니다.
import { listCompanyOptions } from '@/features/companies/queries';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 근로자 등록 폼을 가져옵니다.
import { EmployeeForm } from './EmployeeForm';

// 근로자 직접 등록 화면입니다.
export async function NewEmployeePage() {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 관리자는 회원사를 골라야 하므로 목록을 가져옵니다.
  const companies = session.isAdmin ? await listCompanyOptions() : undefined;
  // 화면을 그립니다.
  return (
    <>
      <h1>근로자 직접 등록</h1>
      <p>입사신고 없이 기존 직원을 근로자 명부에 올립니다. 신규 입사자는 입사 관리에서 입사신고를 작성해 주세요.</p>
      <Panel><EmployeeForm companies={companies} /></Panel>
    </>
  );
}
