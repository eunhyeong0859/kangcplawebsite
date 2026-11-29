// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 회원사 범위 함수를 가져옵니다.
import { resolveCompanyScope } from '@/features/companies/queries';
// 근로자 목록 조회 함수를 가져옵니다.
import { listEmployees } from '@/features/employees/queries';
// 신고내역 목록 패널을 가져옵니다.
import { ReportListView } from '@/shared/report/ReportListView';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 한국 시간 날짜 함수를 가져옵니다.
import { kstDate } from '@/shared/format';

// 퇴사 관리 화면입니다(퇴사신고 내역 + 퇴사예정 근로자 + 계약 만료 예정자).
export async function ResignationPage({ company }: { company?: string }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 볼 회원사 범위를 정합니다.
  const companyId = resolveCompanyScope(session, company);
  // 재직 중인 근로자를 가져옵니다(퇴사예정·계약 만료 확인용).
  const employees = await listEmployees({ companyId, statuses: ['재직', '퇴사예정'] });
  // 퇴사신고가 접수된 근로자입니다.
  const leaving = employees.filter((e) => e.status === '퇴사예정');
  // 한국 시간 기준 오늘 날짜(YYYY-MM-DD)입니다.
  const today = kstDate();
  // 30일 뒤 날짜입니다.
  const in30 = kstDate(30);
  // 30일 안에 계약이 끝나는 기간제 근로자입니다.
  const expiring = employees.filter((e) => e.fixed_term && e.contract_end && e.contract_end >= today && e.contract_end <= in30);
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? '관리자 전용' : '회원사 전용'} / 퇴사 관리</small>
      <h1>퇴사 관리</h1>
      <p>퇴사신고를 작성하고, 처리완료되면 근로자 명부에 퇴사일이 반영됩니다.</p>
      {!session.isAdmin && <div className="toolbar"><Link className="btn primary" href="/resignation/new">＋ 퇴사신고서 작성</Link></div>}
      <Panel title={`계약 만료 30일 이내 기간제 근로자 (${expiring.length}명)`}>
        {/* 계약 만료 예정자가 있으면 표를, 없으면 안내 문구를 보여 줍니다 */}
        {expiring.length ? (
          <div className="scroll">
            <table>
              <thead><tr><th>성명</th>{session.isAdmin && <th>회원사</th>}<th>계약 만료일</th><th></th></tr></thead>
              <tbody>
                {/* 계약 만료 예정자를 한 줄씩 그립니다 */}
                {expiring.map((e) => (
                  <tr key={e.id}>
                    <td><Link href={`/employees/${e.id}`}>{e.name}</Link></td>
                    {session.isAdmin && <td>{e.companies?.name}</td>}
                    <td>{e.contract_end}</td>
                    <td className="row-actions">
                      {!session.isAdmin && <Link className="btn" href={`/employees/change?employee=${e.id}`}>계약 연장(변경신고)</Link>}
                      {!session.isAdmin && <Link className="btn" href={`/resignation/new?employee=${e.id}`}>퇴사신고</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>30일 안에 계약이 끝나는 근로자가 없습니다.</p>}
      </Panel>
      <Panel title={`퇴사 처리 대기 근로자 (${leaving.length}명)`}>
        {leaving.length ? <p>{leaving.map((e, i) => <span key={e.id}>{i > 0 && ', '}<Link href={`/employees/${e.id}`}>{e.name}</Link></span>)}</p> : <p>처리 대기 중인 퇴사자가 없습니다.</p>}
      </Panel>
      <ReportListView session={session} type="퇴사" companyId={companyId} title="퇴사신고 내역" newHref="/resignation/new" />
    </>
  );
}
