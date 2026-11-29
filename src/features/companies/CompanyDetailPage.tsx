// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 찾을 수 없음 화면으로 보내는 함수를 가져옵니다.
import { notFound } from 'next/navigation';
// 관리자 확인 함수를 가져옵니다.
import { requireAdmin } from '@/features/auth/session';
// 패널과 상태 표시를 가져옵니다.
import { Panel } from '@/shared/ui/Panel';
// 날짜 표시 함수를 가져옵니다.
import { koDate } from '@/shared/format';
// 회원사 조회 함수를 가져옵니다.
import { getCompany } from './queries';
// 회원사 수정 폼을 가져옵니다.
import { CompanyForm } from './CompanyForm';
// 담당자 승인 버튼을 가져옵니다.
import { MemberActions } from './MemberActions';

// 회원사 상세 화면입니다(정보 수정 + 소속 담당자 관리 + 바로가기).
export async function CompanyDetailPage({ id }: { id: number }) {
  // 관리자만 들어올 수 있습니다.
  await requireAdmin();
  // 회원사와 담당자를 가져옵니다.
  const { company, members } = await getCompany(id);
  // 없으면 404 입니다.
  if (!company) notFound();
  // 화면을 그립니다.
  return (
    <>
      <small className="muted"><Link href="/companies">회원사 관리</Link> / {company.name}</small>
      <h1>{company.name}</h1>
      <div className="toolbar">
        <Link className="btn" href={`/employees?company=${id}`}>근로자</Link>
        <Link className="btn" href={`/hiring?company=${id}`}>입사신고</Link>
        <Link className="btn" href={`/resignation?company=${id}`}>퇴사신고</Link>
        <Link className="btn" href={`/payroll?company=${id}`}>급여</Link>
        <Link className="btn" href={`/attendance?company=${id}`}>근태</Link>
        <Link className="btn primary" href={`/companies/export?company=${id}`}>엑셀 출력</Link>
      </div>
      <Panel title="회원사 정보"><CompanyForm company={company} /></Panel>
      <Panel title={`담당자 (${members.length}명)`}>
        <div className="scroll">
          <table>
            <thead><tr><th>성명</th><th>이메일</th><th>연락처</th><th>권한</th><th>승인</th><th>가입일</th><th></th></tr></thead>
            <tbody>
              {/* 소속 담당자를 한 줄씩 그립니다 */}
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td><td>{m.email}</td><td>{m.phone}</td><td>{m.role === 'admin' ? '관리자' : '회원'}</td><td>{m.approved ? '승인' : '대기'}</td><td>{koDate(m.created_at)}</td>
                  <td><MemberActions id={m.id} approved={m.approved} role={m.role} /></td>
                </tr>
              ))}
              {members.length === 0 && <tr><td colSpan={7}>소속 담당자가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
