// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 비고·급여 항목과 시트 제목 상수를 가져옵니다.
import { NOTES, PAY_MODES, PAY_PARTS, SHEET_TITLES } from '@/shared/constants';
// 열 정의, 금액 열 목록, 행 변환 함수를 가져옵니다.
import { AMOUNT_KEYS, COLUMNS, toRows } from './columns';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 머리글 칸 하나를 그립니다(rowSpan·colSpan 지원).
function Th({ children, rs = 1, cs = 1 }: { children: React.ReactNode; rs?: number; cs?: number }) {
  // 칸을 그립니다.
  return <th rowSpan={rs} colSpan={cs}>{children}</th>;
}

// 엑셀 원본 양식과 같은 2~3단 머리글을 그립니다.
function SheetHead({ type }: { type: ReportType }) {
  // 입사신고 머리글입니다.
  if (type === '입사') {
    // 2단 머리글을 그립니다.
    return (
      <>
        <tr>
          {['순번', '성명', '주민번호', '주소', '입사일'].map((n) => <Th key={n} rs={2}>{n}</Th>)}
          <Th cs={2}>계약기간</Th>
          {['직위', '부서', '근무장소', '업무내용', '급여운영 방식', '급여제'].map((n) => <Th key={n} rs={2}>{n}</Th>)}
          <Th cs={3}>월급ㆍ일급ㆍ시급 총액</Th>
          <Th cs={4}>월급 구성 항목</Th>
          <Th rs={2}>유형</Th>
          {NOTES.map((n) => <Th key={n} rs={2}>{n}</Th>)}
        </tr>
        <tr>{['기간제 여부', '계약 만료일', ...PAY_MODES, ...PAY_PARTS].map((n) => <Th key={n}>{n}</Th>)}</tr>
      </>
    );
  }
  // 근로조건 변경신고 머리글입니다.
  if (type === '변경') {
    // 3단 머리글을 그립니다.
    return (
      <>
        <tr>
          {['순번', '성명', '변경일', '변경된 계약 만료일'].map((n) => <Th key={n} rs={3}>{n}</Th>)}
          <Th cs={9}>급여 변경 내용</Th>
          <Th rs={3}>급여 외 근로조건<br />변경 내용</Th>
          <Th rs={3}>비고</Th>
        </tr>
        <tr><Th rs={2}>급여운영 방식</Th><Th rs={2}>급여제</Th><Th cs={3}>월급ㆍ일급ㆍ시급 총액</Th><Th cs={4}>월급 구성 항목</Th></tr>
        <tr>{[...PAY_MODES, ...PAY_PARTS].map((n) => <Th key={n}>{n}</Th>)}</tr>
      </>
    );
  }
  // 퇴사신고 머리글(1단)입니다.
  return <tr>{['순번', '성명', '주민번호', '퇴사사유', '마지막 근로일', '비고'].map((n) => <Th key={n}>{n}</Th>)}</tr>;
}

// 신고서 한 건을 엑셀 양식 모양의 표로 보여 줍니다.
export function SheetView({ record }: { record: Pick<ReportRecord, 'type' | 'data'> }) {
  // 이 구분의 열 이름 목록입니다.
  const keys = COLUMNS[record.type];
  // 열 순서대로 바꾼 값 한 줄입니다.
  const row = toRows(record.type, [record])[0];
  // 표를 그립니다.
  return (
    <section className="panel sheet">
      <div className="sheet-title">{SHEET_TITLES[record.type]}</div>
      <div className="sheet-sub">[  회  사  현  황  ]</div>
      <div className="scroll">
        <table className="xl">
          <thead><SheetHead type={record.type} /></thead>
          <tbody>
            <tr>
              {/* 엑셀 열 순서대로 셀을 그립니다 */}
              {keys.map((k, i) => {
                // 빈 열은 양식에서 생략합니다.
                if (!k) return null;
                // 셀 값입니다.
                const v = row[i];
                // 금액 열은 천 단위 쉼표를 붙입니다.
                const text = AMOUNT_KEYS.has(k) && v !== '' ? Number(v).toLocaleString('ko-KR') : String(v);
                // 셀 모양(입력칸 초록, 금액 오른쪽 정렬, 긴 글 줄바꿈)을 정합니다.
                const cls = [k === '순번' ? '' : 'in', AMOUNT_KEYS.has(k) ? 'num' : '', /주소|내용|비고/.test(k) ? 'wrap' : ''].join(' ').trim();
                // 셀을 그립니다.
                return <td key={i} className={cls} style={{ whiteSpace: cls.includes('wrap') ? 'pre-wrap' : undefined }}>{text}</td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
