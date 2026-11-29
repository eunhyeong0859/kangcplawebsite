// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 관리자 확인 함수를 가져옵니다.
import { requireAdmin } from '@/features/auth/session';
// 패널 컴포넌트를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 날짜 표시 함수를 가져옵니다.
import { koDate } from '@/shared/format';
// 회원사 조회 함수들을 가져옵니다.
import { listCompaniesWithCounts, listPendingMembers } from './queries';
// 회원사 등록 폼을 가져옵니다.
import { CompanyForm } from './CompanyForm';
// 담당자 승인 버튼을 가져옵니다.
import { MemberActions } from './MemberActions';

// 회원사 관리 화면입니다(관리자 전용: 가입 승인, 회원사 목록·등록, 엑셀 출력).
export async function CompaniesPage() {
  // 관리자만 들어올 수 있습니다.
  await requireAdmin();
  // 회원사 목록과 승인 대기 담당자를 동시에 가져옵니다.
  const [companies, pending] = await Promise.all([listCompaniesWithCounts(), listPendingMembers()]);
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">관리자 전용 / 회원사 관리</small>
      <h1>회원사 관리</h1>
      <div className="toolbar"><Link className="btn primary" href="/companies/export">노무관리신고서 엑셀 출력</Link></div>
      <Panel title={`가입 승인 대기 (${pending.length}명)`}>
        <div className="scroll">
          <table>
            <thead><tr><th>회원사</th><th>성명</th><th>이메일</th><th>연락처</th><th>가입일</th><th></th></tr></thead>
            <tbody>
              {/* 승인 대기 담당자를 한 줄씩 그립니다 */}
              {pending.map((p) => (
                <tr key={p.id}>
                  <td>{p.companies?.name ?? '(회사 미지정)'}</td><td>{p.name}</td><td>{p.email}</td><td>{p.phone}</td><td>{koDate(p.created_at)}</td>
                  <td><MemberActions id={p.id} approved={p.approved} role={p.role} /></td>
                </tr>
              ))}
              {pending.length === 0 && <tr><td colSpan={6}>승인 대기 중인 담당자가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={`회원사 목록 (${companies.length}곳)`}>
        <div className="scroll">
          <table>
            <thead><tr><th>회원사명</th><th>사업자등록번호</th><th>대표 메일</th><th className="num">담당자</th><th className="num">재직 근로자</th><th>등록일</th><th></th></tr></thead>
            <tbody>
              {/* 회원사를 한 줄씩 그립니다 */}
              {companies.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td><td>{c.biz_no}</td><td>{c.contact_email}</td><td className="num">{c.members}</td><td className="num">{c.activeEmployees}</td><td>{koDate(c.created_at)}</td>
                  <td><Link className="btn" href={`/companies/${c.id}`}>관리</Link></td>
                </tr>
              ))}
              {companies.length === 0 && <tr><td colSpan={7}>등록된 회원사가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="신규 회원사 등록"><CompanyForm /></Panel>
    </>
  );
}
