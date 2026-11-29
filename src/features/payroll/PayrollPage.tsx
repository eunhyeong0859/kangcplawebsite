// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 회원사 범위·목록 함수를 가져옵니다.
import { listCompanyOptions, resolveCompanyScope } from '@/features/companies/queries';
// 근로자 목록 함수를 가져옵니다.
import { listEmployees } from '@/features/employees/queries';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 회원사 선택 상자를 가져옵니다.
import { CompanyFilter } from '@/shared/ui/CompanyFilter';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 월·금액 함수를 가져옵니다.
import { nextMonthStart, normalizeMonth, won } from '@/shared/format';
// 급여 입력 폼을 가져옵니다.
import { PayrollForm } from './PayrollForm';
// 급여 삭제 서버 액션을 가져옵니다.
import { deletePayroll } from './actions';

// 급여 관리 화면입니다(월별 급여 대장 + 입력).
export async function PayrollPage({ company, month: monthParam }: { company?: string; month?: string }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 볼 회원사 범위를 정합니다.
  const companyId = resolveCompanyScope(session, company);
  // 조회할 달(YYYY-MM)입니다.
  const month = normalizeMonth(monthParam);
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 이번 달 급여 조회를 준비합니다(근로자 이름·회사명 포함).
  let query = supabase.from('payroll').select('*, employees(name, companies(name))').gte('pay_month', `${month}-01`).lt('pay_month', nextMonthStart(month)).order('employee_id');
  // 회원사 조건을 붙입니다.
  if (companyId) query = query.eq('company_id', companyId);
  // 급여, 근로자, 회원사 목록을 동시에 가져옵니다.
  const [{ data: rows }, employees, companies] = await Promise.all([
    query, // 급여 기록
    listEmployees({ companyId, statuses: ['재직', '퇴사예정', '입사대기'] }), // 입력할 근로자
    session.isAdmin ? listCompanyOptions() : Promise.resolve([]), // 회원사
  ]);
  // 급여 기록 목록입니다.
  const list = rows ?? [];
  // 열별 합계를 계산합니다.
  const sum = (k: 'base_pay' | 'overtime_pay' | 'other_pay' | 'deductions' | 'net_pay') => list.reduce((s, r) => s + r[k], 0);
  // 아직 급여가 입력되지 않은 근로자입니다.
  const missing = employees.filter((e) => e.status === '재직' && !list.some((r) => r.employee_id === e.id));
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? '관리자 전용' : '회원사 전용'} / 급여 관리</small>
      <h1>급여 관리</h1>
      <p>근로자별 월 급여를 기록하고 합계를 확인합니다. 급여 조건 자체가 바뀌면 근로자 관리에서 근로조건 변경신고를 해 주세요.</p>
      <form className="toolbar">
        {session.isAdmin && <CompanyFilter companies={companies} value={companyId} />}
        {session.isAdmin && companyId && <input type="hidden" name="company" value={companyId} />}
        <input type="month" name="month" defaultValue={month} aria-label="귀속월" />
        <button>조회</button>
      </form>
      <div className="stats">
        <div className="stat"><small>지급 인원</small><b>{list.length}명</b></div>
        <div className="stat"><small>지급 총액(세전)</small><b>{won(sum('base_pay') + sum('overtime_pay') + sum('other_pay'))}</b></div>
        <div className="stat"><small>공제 합계</small><b>{won(sum('deductions'))}</b></div>
        <div className="stat"><small>실지급 합계</small><b>{won(sum('net_pay'))}</b></div>
      </div>
      <Panel title={`${month} 급여 대장`}>
        <div className="scroll">
          <table>
            <thead><tr>{session.isAdmin && <th>회원사</th>}<th>성명</th><th className="num">기본급</th><th className="num">수당</th><th className="num">기타</th><th className="num">공제</th><th className="num">실지급액</th><th>지급일</th><th>메모</th><th></th></tr></thead>
            <tbody>
              {/* 급여 기록을 한 줄씩 그립니다 */}
              {list.map((r) => (
                <tr key={r.id}>
                  {session.isAdmin && <td>{r.employees?.companies?.name}</td>}
                  <td>{r.employees?.name}</td>
                  <td className="num">{won(r.base_pay)}</td>
                  <td className="num">{won(r.overtime_pay)}</td>
                  <td className="num">{won(r.other_pay)}</td>
                  <td className="num">{won(r.deductions)}</td>
                  <td className="num"><b>{won(r.net_pay)}</b></td>
                  <td>{r.paid_on}</td>
                  <td>{r.memo}</td>
                  <td><form action={deletePayroll.bind(null, r.id)}><button>삭제</button></form></td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={10}>이 달의 급여 기록이 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
        {missing.length > 0 && <p className="muted">미입력 재직자: {missing.map((e) => e.name).join(', ')}</p>}
      </Panel>
      <Panel title="급여 입력">
        <PayrollForm employees={employees.map((e) => ({ id: e.id, name: e.name, company: session.isAdmin ? e.companies?.name : undefined }))} month={month} />
      </Panel>
    </>
  );
}
