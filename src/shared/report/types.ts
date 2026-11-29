// 신고 구분·상태 타입과 JSON 타입을 가져옵니다.
import type { Json, ReportStatus, ReportType } from '@/lib/supabase/database.types';

// 신고서 입력값(항목명 → 값) 모음입니다. 예: { 성명: '홍길동', 입사일: '2026-11-29' }
export type ReportData = Record<string, string>;

// 화면·엑셀에서 공통으로 쓰는 신고서 한 건의 모양입니다.
export type ReportRecord = {
  id: number; // 신고 번호
  type: ReportType; // 신고 구분
  company: string; // 회원사명
  companyId: number; // 회원사 번호
  data: ReportData; // 입력값
  status: ReportStatus; // 처리 상태
  effectiveDate: string | null; // 적용일
  createdAt: string; // 제출 시각
  rrnMasked: string | null; // 가린 주민번호
  employeeId: number | null; // 연결된 근로자 번호
  submitter: { name: string; email: string; phone: string | null } | null; // 제출 담당자
};

// DB 의 jsonb 값을 문자열 사전(ReportData)으로 안전하게 바꿉니다.
export function toReportData(json: Json): ReportData {
  // 객체가 아니면 빈 사전을 돌려줍니다.
  if (!json || typeof json !== 'object' || Array.isArray(json)) return {};
  // 각 값을 문자열로 바꿔 새 사전을 만듭니다.
  return Object.fromEntries(Object.entries(json).map(([k, v]) => [k, v == null ? '' : String(v)]));
}
