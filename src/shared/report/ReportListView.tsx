// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 세션 타입을 가져옵니다.
import type { Session } from '@/features/auth/session';
// 회원사 목록 조회 함수를 가져옵니다.
import { listCompanyOptions } from '@/features/companies/queries';
// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 회원사 선택 상자를 가져옵니다.
import { CompanyFilter } from '@/shared/ui/CompanyFilter';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 신고서 목록 조회 함수를 가져옵니다.
import { listReports } from './queries';
// 신고내역 표를 가져옵니다.
import { ReportTable } from './ReportTable';

// 특정 구분(입사·변경·퇴사)의 신고내역 목록 패널입니다. 입사 관리·퇴사 관리·근로자 관리에서 함께 씁니다.
export async function ReportListView({ session, type, companyId, title, newHref }: { session: Session; type: ReportType; companyId: number | null; title: string; newHref?: string }) {
  // 신고서와 (관리자일 때) 회원사 목록을 동시에 가져옵니다.
  const [reports, companies] = await Promise.all([
    listReports({ type, companyId }), // 신고서 목록
    session.isAdmin ? listCompanyOptions() : Promise.resolve([]), // 회원사 목록
  ]);
  // 접수완료(처리 대기) 건수입니다.
  const waiting = reports.filter((r) => r.status === '접수완료').length;
  // 패널을 그립니다.
  return (
    <Panel title={`${title} (${reports.length}건 · 처리 대기 ${waiting}건)`}>
      <div className="toolbar" style={{ marginTop: 0, marginBottom: 12 }}>
        {session.isAdmin && <CompanyFilter companies={companies} value={companyId} />}
        {!session.isAdmin && newHref && <Link className="btn primary" href={newHref}>신고서 작성</Link>}
      </div>
      <ReportTable reports={reports} showCompany={session.isAdmin} />
    </Panel>
  );
}
