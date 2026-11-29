// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 회원사 범위·목록 함수를 가져옵니다.
import { listCompanyOptions, resolveCompanyScope } from '@/features/companies/queries';
// 근로자 상태 타입을 가져옵니다.
import type { EmployeeStatus } from '@/lib/supabase/database.types';
// 신고내역 목록 패널을 가져옵니다.
import { ReportListView } from '@/shared/report/ReportListView';
// 회원사 선택 상자를 가져옵니다.
import { CompanyFilter } from '@/shared/ui/CompanyFilter';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 상태 표시를 가져옵니다.
import { StatusPill } from '@/shared/ui/StatusPill';
// 금액 표시 함수를 가져옵니다.
import { won } from '@/shared/format';
// 근로자 목록 조회 함수를 가져옵니다.
import { listEmployees } from './queries';

// 주소 쿼리값(?company=&status=&q=)의 모양입니다.
type Search = { company?: string; status?: string; q?: string };

// 근로자 관리 목록 화면입니다(근로자 명부 + 근로조건 변경신고 내역).
export async function EmployeesPage({ searchParams }: { searchParams: Search }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 볼 회원사 범위를 정합니다.
  const companyId = resolveCompanyScope(session, searchParams.company);
  // 상태 필터(기본: 퇴사자 제외)입니다.
  const statusFilter = searchParams.status === '전체' ? undefined : searchParams.status === '퇴사' ? (['퇴사'] as EmployeeStatus[]) : (['입사대기', '재직', '퇴사예정'] as EmployeeStatus[]);
  // 근로자 목록과 회원사 목록을 동시에 가져옵니다.
  const [employees, companies] = await Promise.all([
    listEmployees({ companyId, statuses: statusFilter, search: searchParams.q }), // 근로자
    session.isAdmin ? listCompanyOptions() : Promise.resolve([]), // 회원사(관리자만)
  ]);
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? '관리자 전용' : '회원사 전용'} / 근로자 관리</small>
      <h1>근로자 관리</h1>
      <p>입사신고가 접수되면 근로자가 자동으로 등록되고, 처리완료되면 재직으로 바뀝니다. 기존 직원은 직접 등록할 수 있습니다.</p>
      <form className="toolbar">
        {session.isAdmin && <CompanyFilter companies={companies} value={companyId} />}
        <select name="status" defaultValue={searchParams.status ?? ''} aria-label="상태">
          <option value="">재직자(입사대기·재직·퇴사예정)</option>
          <option value="퇴사">퇴사자</option>
          <option value="전체">전체</option>
        </select>
        <input name="q" placeholder="성명 검색" defaultValue={searchParams.q ?? ''} />
        {companyId && session.isAdmin && <input type="hidden" name="company" value={companyId} />}
        <button>조회</button>
        <Link className="btn primary" href="/employees/new">근로자 직접 등록</Link>
        {!session.isAdmin && <Link className="btn" href="/employees/change">근로조건 변경신고</Link>}
      </form>
      <Panel title={`근로자 명부 (${employees.length}명)`}>
        <div className="scroll">
          <table>
            <thead>
              <tr>{session.isAdmin && <th>회원사</th>}<th>성명</th><th>상태</th><th>입사일</th><th>직위</th><th>부서</th><th>급여제</th><th className="num">급여 총액</th><th>계약 만료일</th><th>상세</th></tr>
            </thead>
            <tbody>
              {/* 근로자를 한 줄씩 그립니다 */}
              {employees.map((e) => (
                <tr key={e.id}>
                  {session.isAdmin && <td>{e.companies?.name}</td>}
                  <td>{e.name}</td>
                  <td><StatusPill status={e.status} /></td>
                  <td>{e.hire_date}</td>
                  <td>{e.position}</td>
                  <td>{e.department}</td>
                  <td>{e.pay_type}</td>
                  <td className="num">{won(e.pay_total)}</td>
                  <td>{e.fixed_term ? e.contract_end : ''}</td>
                  <td><Link className="btn" href={`/employees/${e.id}`}>보기</Link></td>
                </tr>
              ))}
              {employees.length === 0 && <tr><td colSpan={10}>등록된 근로자가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <ReportListView session={session} type="변경" companyId={companyId} title="근로조건 변경신고 내역" newHref="/employees/change" />
    </>
  );
}
