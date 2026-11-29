// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 상태 표시 컴포넌트를 가져옵니다.
import { StatusPill } from '@/shared/ui/StatusPill';
// 날짜 표시 함수를 가져옵니다.
import { koDate } from '@/shared/format';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 신고내역 표입니다. showCompany 가 참이면 회원사·담당자 열을 함께 보여 줍니다(관리자용).
export function ReportTable({ reports, showCompany }: { reports: ReportRecord[]; showCompany: boolean }) {
  // 표를 그립니다.
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {showCompany && <><th>회원사</th><th>담당자</th></>}
            <th>신고구분</th><th>성명</th><th>적용일</th><th>제출일</th><th>상태</th><th>상세</th>
          </tr>
        </thead>
        <tbody>
          {/* 신고서를 한 줄씩 그립니다 */}
          {reports.map((r) => (
            <tr key={r.id}>
              {showCompany && <><td>{r.company}</td><td>{r.submitter?.name}</td></>}
              <td>{r.type}신고</td>
              <td>{r.data['성명']}</td>
              <td>{r.effectiveDate}</td>
              <td>{koDate(r.createdAt)}</td>
              <td><StatusPill status={r.status} /></td>
              <td><Link className="btn" href={`/reports/${r.id}`}>보기</Link></td>
            </tr>
          ))}
          {reports.length === 0 && <tr><td colSpan={8}>제출된 신고내역이 없습니다.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
