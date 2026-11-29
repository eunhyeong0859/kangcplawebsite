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

// 입사 관리 화면입니다(입사신고 내역 + 입사대기 근로자).
export async function HiringPage({ company }: { company?: string }) {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 볼 회원사 범위를 정합니다.
  const companyId = resolveCompanyScope(session, company);
  // 입사 처리를 기다리는 근로자를 가져옵니다.
  const waiting = await listEmployees({ companyId, statuses: ['입사대기'] });
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? '관리자 전용' : '회원사 전용'} / 입사 관리</small>
      <h1>입사 관리</h1>
      <p>신규 근로자의 입사신고를 작성하고 처리 현황을 확인합니다.</p>
      {!session.isAdmin && <div className="toolbar"><Link className="btn primary" href="/hiring/new">＋ 입사신고서 작성</Link></div>}
      <Panel title={`입사 처리 대기 근로자 (${waiting.length}명)`}>
        {/* 입사대기 근로자가 있으면 이름을, 없으면 안내 문구를 보여 줍니다 */}
        {waiting.length ? (
          <p>{waiting.map((e, i) => <span key={e.id}>{i > 0 && ', '}<Link href={`/employees/${e.id}`}>{e.name}</Link>{session.isAdmin && ` (${e.companies?.name})`}</span>)}</p>
        ) : <p>처리 대기 중인 입사자가 없습니다.</p>}
      </Panel>
      <ReportListView session={session} type="입사" companyId={companyId} title="입사신고 내역" newHref="/hiring/new" />
    </>
  );
}
