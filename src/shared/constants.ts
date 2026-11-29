// 신고 구분·근태 구분 타입을 가져옵니다.
import type { AttendanceKind, ReportType } from '@/lib/supabase/database.types';

// 신고 구분 목록(입사·변경·퇴사)입니다.
export const REPORT_TYPES: ReportType[] = ['입사', '변경', '퇴사'];
// 급여운영 방식 선택지입니다(엑셀 양식의 총액 3개 열과 순서가 같아야 합니다).
export const PAY_MODES = ['그로스제 (세전계약)', '그로스제 (세후계약)', '네트제'] as const;
// 급여제 선택지입니다.
export const PAY_TYPES = ['월급제', '일급제', '시급제'] as const;
// 월급 구성 항목 이름입니다(엑셀 양식 열 순서).
export const PAY_PARTS = ['식대', '차량유지비', '기타1', '기타2'] as const;
// 비고1~비고10 항목 이름을 만듭니다.
export const NOTES = Array.from({ length: 10 }, (_, i) => `비고${i + 1}`);
// 퇴사사유 선택지입니다.
export const RESIGN_REASONS = ['자진퇴사', '권고사직', '기간만료', '해고', '기타'] as const;
// 근태 구분 선택지입니다.
export const ATTENDANCE_KINDS: AttendanceKind[] = ['출근', '연차', '반차', '병가', '결근', '지각', '조퇴', '외근', '기타'];
// 신고 구분별 엑셀 시트 제목입니다.
export const SHEET_TITLES: Record<ReportType, string> = {
  입사: '입  사  신  고', // 입사 시트 제목
  변경: '근 로 조 건   변 경 신 고', // 변경 시트 제목
  퇴사: '퇴  사  신  고', // 퇴사 시트 제목
};
// 홈 타일에 보여 줄 신고별 설명입니다.
export const REPORT_DESCRIPTIONS: Record<ReportType, string> = {
  입사: '신규 근로자 등록', // 입사 설명
  변경: '근로조건 변경', // 변경 설명
  퇴사: '근로관계 종료', // 퇴사 설명
};
// 신고 구분별 작성 화면 주소입니다(기능 폴더별로 나뉨).
export const REPORT_NEW_PATH: Record<ReportType, string> = {
  입사: '/hiring/new', // 입사 관리
  변경: '/employees/change', // 근로자 관리(근로조건 변경)
  퇴사: '/resignation/new', // 퇴사 관리
};
