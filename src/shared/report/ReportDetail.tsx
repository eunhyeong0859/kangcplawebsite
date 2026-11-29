// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 엑셀 파일명 함수를 가져옵니다.
import { xlsxFileName } from '@/lib/xlsx/build';
// 날짜 표시 함수를 가져옵니다.
import { koDateTime } from '@/shared/format';
// 상태 표시 컴포넌트를 가져옵니다.
import { StatusPill } from '@/shared/ui/StatusPill';
// 엑셀 양식 모양 표를 가져옵니다.
import { SheetView } from './SheetView';
// 상세 화면 버튼들을 가져옵니다.
import { ReportActions } from './ReportActions';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 신고 구분별로 돌아갈 목록 주소입니다.
const LIST_HREF = { 입사: '/hiring', 변경: '/employees', 퇴사: '/resignation' } as const;

// 신고서 상세 화면입니다(엑셀 양식 모양 표 + 버튼).
export function ReportDetail({ record, isAdmin }: { record: ReportRecord; isAdmin: boolean }) {
  // 화면을 그립니다.
  return (
    <>
      <h1>{record.type}신고 상세 <StatusPill status={record.status} /></h1>
      <p>
        {record.company} · 담당자 {record.submitter ? `${record.submitter.name} (${record.submitter.email})` : ''} · 제출일 {koDateTime(record.createdAt)}{isAdmin ? ` · ${xlsxFileName([record], record.company)}` : ''}
      </p>
      {record.employeeId && <p><Link href={`/employees/${record.employeeId}`}>근로자 정보 보기 →</Link></p>}
      <SheetView record={record} />
      <ReportActions record={record} isAdmin={isAdmin} />
      <div className="foot"><Link className="btn" href={LIST_HREF[record.type]}>목록으로</Link></div>
    </>
  );
}
