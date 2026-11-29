// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 급여·비고 항목 상수를 가져옵니다.
import { NOTES, PAY_MODES, PAY_PARTS } from '@/shared/constants';
// 신고서 한 건 타입을 가져옵니다.
import type { ReportRecord } from './types';

// 엑셀 원본 양식의 열 순서입니다. 빈 문자열('')은 양식에서 비워 두는 열입니다.
export const COLUMNS: Record<ReportType, string[]> = {
  // 입사신고서 A열부터의 항목입니다.
  입사: ['순번', '성명', '주민번호', '주소', '입사일', '', '', '기간제 여부', '계약 만료일', '', '', '직위', '부서', '근무장소', '업무내용', '급여운영 방식', '급여제', ...PAY_MODES, ...PAY_PARTS, '유형', ...NOTES],
  // 근로조건 변경신고서 A열부터의 항목입니다.
  변경: ['순번', '성명', '변경일', '변경된 계약 만료일', '급여운영 방식', '급여제', ...PAY_MODES, ...PAY_PARTS, '급여 외 근로조건 변경 내용', '비고'],
  // 퇴사신고서 A열부터의 항목입니다.
  퇴사: ['순번', '성명', '주민번호', '퇴사사유', '마지막 근로일', '비고'],
};

// 금액이 들어가는 열 이름 모음입니다(천 단위 쉼표 표시용).
export const AMOUNT_KEYS = new Set<string>([...PAY_MODES, ...PAY_PARTS]);

// 신고서 목록을 엑셀 열 순서대로 값 배열(행)로 바꿉니다.
export function toRows(type: ReportType, records: Pick<ReportRecord, 'type' | 'data'>[]): (string | number)[][] {
  // 해당 구분의 신고만 골라 한 줄씩 변환합니다.
  return records
    // 같은 구분의 신고만 남깁니다.
    .filter((r) => r.type === type)
    // 각 신고를 열 순서대로 값 배열로 만듭니다.
    .map((r, i) =>
      // 열 이름 하나하나에 맞는 값을 꺼냅니다.
      COLUMNS[type].map((key) => {
        // 순번 열은 1부터 매깁니다.
        if (key === '순번') return i + 1;
        // 빈 열은 비워 둡니다.
        if (!key) return '';
        // 급여 총액 3개 열 중 선택한 급여운영 방식 열에만 총액을 넣습니다.
        if ((PAY_MODES as readonly string[]).includes(key)) return r.data['급여운영 방식'] === key ? r.data['급여 총액'] ?? '' : '';
        // 날짜 열(…일)은 2026-11-29 → 20261129 로 바꿉니다.
        if (key.endsWith('일')) return String(r.data[key] ?? '').replaceAll('-', '');
        // 나머지는 입력값을 그대로 씁니다.
        return r.data[key] ?? '';
      }),
    );
}
