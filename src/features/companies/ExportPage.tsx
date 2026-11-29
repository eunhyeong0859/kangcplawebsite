// 관리자 확인 함수를 가져옵니다.
import { requireAdmin } from '@/features/auth/session';
// 신고서 조회 함수를 가져옵니다.
import { listReports } from '@/shared/report/queries';
// 회원사 선택 상자를 가져옵니다.
import { CompanyFilter } from '@/shared/ui/CompanyFilter';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 회원사 목록 함수를 가져옵니다.
import { listCompanyOptions } from './queries';
// 엑셀 출력 패널을 가져옵니다.
import { ExportPanel } from './ExportPanel';

// 노무관리신고서 엑셀 출력 화면입니다(관리자 전용, ?company=&status=).
export async function ExportPage({ company, status }: { company?: string; status?: string }) {
  // 관리자만 들어올 수 있습니다.
  await requireAdmin();
  // 회원사 목록을 가져옵니다.
  const companies = await listCompanyOptions();
  // 고른 회원사 번호입니다.
  const companyId = Number(company) || null;
  // 고른 회원사 정보입니다.
  const selected = companies.find((c) => c.id === companyId);
  // 회원사를 골랐으면 그 회사의 신고서를 오래된 순으로 가져옵니다(양식에 순서대로 들어가도록).
  const reports = selected ? (await listReports({ companyId: selected.id, status: status ?? '접수완료' })).reverse() : [];
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">관리자 전용 / 회원사 관리 / 엑셀 출력</small>
      <h1>노무관리신고서 출력</h1>
      <Panel title="회원사 및 신고 유형">
        <form className="toolbar" style={{ marginTop: 0 }}>
          <CompanyFilter companies={companies} value={companyId} allowAll={false} />
          {companyId && <input type="hidden" name="company" value={companyId} />}
          <select name="status" defaultValue={status ?? '접수완료'} aria-label="처리 상태">
            <option value="접수완료">처리 대기(접수완료)만</option>
            <option value="처리완료">처리완료만</option>
            <option value="전체">전체</option>
          </select>
          <button>조회</button>
        </form>
        {selected ? <ExportPanel reports={reports} company={selected.name} /> : <p>회원사를 먼저 선택하세요.</p>}
      </Panel>
    </>
  );
}
