// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 회원사 범위·목록 함수를 가져옵니다.
import { listCompanyOptions, resolveCompanyScope } from '@/features/companies/queries';
// 근로자 목록 함수를 가져옵니다.
import { listEmployees } from '@/features/employees/queries';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 근태 구분 목록을 가져옵니다.
import { ATTENDANCE_KINDS } from '@/shared/constants';
// 회원사 선택 상자를 가져옵니다.
import { CompanyFilter } from '@/shared/ui/CompanyFilter';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 월 함수를 가져옵니다.
import { nextMonthStart, normalizeMonth } from '@/shared/format';
// 근태 입력 폼을 가져옵니다.
import { AttendanceForm } from './AttendanceForm';
// 근태 삭제 서버 액션을 가져옵니다.
import { deleteAttendance } from './actions';

// 근태 관리 화면입니다(월별 근로자 요약 + 상세 기록 + 입력).
export async function AttendancePage({ company, month: monthParam }: { company?: string; month?: string }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 볼 회원사 범위를 정합니다.
  const companyId = resolveCompanyScope(session, company);
  // 조회할 달(YYYY-MM)입니다.
  const month = normalizeMonth(monthParam);
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 이번 달 근태 조회를 준비합니다(근로자 이름·회사명 포함, 최신 날짜순).
  let query = supabase.from('attendance').select('*, employees(name, companies(name))').gte('work_date', `${month}-01`).lt('work_date', nextMonthStart(month)).order('work_date', { ascending: false });
  // 회원사 조건을 붙입니다.
  if (companyId) query = query.eq('company_id', companyId);
  // 근태, 근로자, 회원사 목록을 동시에 가져옵니다.
  const [{ data: rows }, employees, companies] = await Promise.all([
    query, // 근태 기록
    listEmployees({ companyId, statuses: ['재직', '퇴사예정', '입사대기'] }), // 입력할 근로자
    session.isAdmin ? listCompanyOptions() : Promise.resolve([]), // 회원사
  ]);
  // 근태 기록 목록입니다.
  const list = rows ?? [];
  // 요약 표에 보여 줄 구분(출근 제외: 예외 근태만 집계)입니다.
  const summaryKinds = ATTENDANCE_KINDS.filter((k) => k !== '출근');
  // 근로자별·구분별 건수를 셉니다.
  const summary = employees
    // 근로자마다 구분별 건수를 계산합니다.
    .map((e) => ({ employee: e, counts: summaryKinds.map((k) => list.filter((r) => r.employee_id === e.id && r.kind === k).length) }))
    // 기록이 하나라도 있는 근로자만 남깁니다.
    .filter((s) => s.counts.some((c) => c > 0));
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? '관리자 전용' : '회원사 전용'} / 근태 관리</small>
      <h1>근태 관리</h1>
      <p>연차·병가·결근·지각 등 근태를 기록하고 월별로 집계합니다.</p>
      <form className="toolbar">
        {session.isAdmin && <CompanyFilter companies={companies} value={companyId} />}
        {session.isAdmin && companyId && <input type="hidden" name="company" value={companyId} />}
        <input type="month" name="month" defaultValue={month} aria-label="조회 월" />
        <button>조회</button>
      </form>
      <Panel title={`${month} 근로자별 근태 요약`}>
        <div className="scroll">
          <table>
            <thead><tr><th>성명</th>{session.isAdmin && <th>회원사</th>}{summaryKinds.map((k) => <th key={k} className="num">{k}</th>)}</tr></thead>
            <tbody>
              {/* 근로자별 요약 행을 그립니다 */}
              {summary.map((s) => (
                <tr key={s.employee.id}>
                  <td>{s.employee.name}</td>
                  {session.isAdmin && <td>{s.employee.companies?.name}</td>}
                  {s.counts.map((c, i) => <td key={i} className="num">{c || ''}</td>)}
                </tr>
              ))}
              {summary.length === 0 && <tr><td colSpan={summaryKinds.length + 2}>이 달의 예외 근태 기록이 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="근태 입력">
        <AttendanceForm employees={employees.map((e) => ({ id: e.id, name: e.name, company: session.isAdmin ? e.companies?.name : undefined }))} />
      </Panel>
      <Panel title={`${month} 근태 기록 (${list.length}건)`}>
        <div className="scroll">
          <table>
            <thead><tr><th>일자</th>{session.isAdmin && <th>회원사</th>}<th>성명</th><th>구분</th><th>시간</th><th>메모</th><th></th></tr></thead>
            <tbody>
              {/* 근태 기록을 한 줄씩 그립니다 */}
              {list.map((r) => (
                <tr key={r.id}>
                  <td>{r.work_date}</td>
                  {session.isAdmin && <td>{r.employees?.companies?.name}</td>}
                  <td>{r.employees?.name}</td>
                  <td>{r.kind}</td>
                  <td>{r.hours ?? ''}</td>
                  <td>{r.memo}</td>
                  <td><form action={deleteAttendance.bind(null, r.id)}><button>삭제</button></form></td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={7}>기록이 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
