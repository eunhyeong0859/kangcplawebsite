// 페이지 이동 링크와 404 함수를 가져옵니다.
import Link from 'next/link';
// 찾을 수 없음 화면으로 보내는 함수를 가져옵니다.
import { notFound } from 'next/navigation';
// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 신고서 조회 함수를 가져옵니다.
import { listReports } from '@/shared/report/queries';
// 신고내역 표를 가져옵니다.
import { ReportTable } from '@/shared/report/ReportTable';
// 패널과 상태 표시를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 상태 표시를 가져옵니다.
import { StatusPill } from '@/shared/ui/StatusPill';
// 금액 표시 함수를 가져옵니다.
import { won } from '@/shared/format';
// 근로자 조회 함수를 가져옵니다.
import { getEmployee } from './queries';
// 근로자 수정 폼을 가져옵니다.
import { EmployeeForm } from './EmployeeForm';
// 근로자 삭제 서버 액션을 가져옵니다.
import { deleteEmployee } from './actions';

// 근로자 상세 화면입니다(기본 정보 수정, 관련 신고·급여·근태).
export async function EmployeeDetailPage({ id }: { id: number }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 근로자를 조회합니다.
  const employee = await getEmployee(id);
  // 없거나 권한이 없으면 404 입니다.
  if (!employee) notFound();
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 관련 신고, 최근 급여 6건, 최근 근태 10건을 동시에 가져옵니다.
  const [reports, payroll, attendance] = await Promise.all([
    listReports({ employeeId: id }), // 연결된 신고서
    supabase.from('payroll').select('*').eq('employee_id', id).order('pay_month', { ascending: false }).limit(6), // 급여
    supabase.from('attendance').select('*').eq('employee_id', id).order('work_date', { ascending: false }).limit(10), // 근태
  ]);
  // 퇴사하지 않은 근로자인지 확인합니다(변경·퇴사신고 버튼 표시용).
  const active = employee.status !== '퇴사';
  // 화면을 그립니다.
  return (
    <>
      <small className="muted"><Link href="/employees">근로자 관리</Link> / 상세</small>
      <h1>{employee.name} <StatusPill status={employee.status} /></h1>
      <p>{employee.companies?.name} · 주민번호 {employee.rrn_masked ?? '미등록'} · 입사일 {employee.hire_date ?? '-'}{employee.resign_date ? ` · 퇴사일 ${employee.resign_date}` : ''}</p>
      {/* 회원사 담당자이고 재직 중일 때만 신고 버튼을 보여 줍니다 */}
      {!session.isAdmin && active && (
        <div className="toolbar">
          <Link className="btn" href={`/employees/change?employee=${id}`}>근로조건 변경신고</Link>
          <Link className="btn" href={`/resignation/new?employee=${id}`}>퇴사신고</Link>
        </div>
      )}
      <Panel title="기본 정보"><EmployeeForm employee={employee} /></Panel>
      <Panel title="관련 신고서"><ReportTable reports={reports} showCompany={false} /></Panel>
      <Panel title="최근 급여 (6개월)">
        <div className="scroll">
          <table>
            <thead><tr><th>귀속월</th><th className="num">기본급</th><th className="num">수당</th><th className="num">기타</th><th className="num">공제</th><th className="num">실지급액</th></tr></thead>
            <tbody>
              {/* 급여 기록을 한 줄씩 그립니다 */}
              {(payroll.data ?? []).map((p) => (
                <tr key={p.id}><td>{p.pay_month.slice(0, 7)}</td><td className="num">{won(p.base_pay)}</td><td className="num">{won(p.overtime_pay)}</td><td className="num">{won(p.other_pay)}</td><td className="num">{won(p.deductions)}</td><td className="num"><b>{won(p.net_pay)}</b></td></tr>
              ))}
              {!payroll.data?.length && <tr><td colSpan={6}>급여 기록이 없습니다. <Link href="/payroll">급여 관리</Link>에서 입력하세요.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="최근 근태 (10건)">
        <div className="scroll">
          <table>
            <thead><tr><th>일자</th><th>구분</th><th>시간</th><th>메모</th></tr></thead>
            <tbody>
              {(attendance.data ?? []).map((a) => <tr key={a.id}><td>{a.work_date}</td><td>{a.kind}</td><td>{a.hours ?? ''}</td><td>{a.memo}</td></tr>)}
              {!attendance.data?.length && <tr><td colSpan={4}>근태 기록이 없습니다. <Link href="/attendance">근태 관리</Link>에서 입력하세요.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      {/* 관리자에게만 삭제 버튼을 보여 줍니다 */}
      {session.isAdmin && (
        <form action={deleteEmployee.bind(null, id)} className="foot">
          <button>근로자 삭제</button>
        </form>
      )}
    </>
  );
}
