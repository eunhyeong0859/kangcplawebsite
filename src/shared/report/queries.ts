// 서버 전용 코드임을 표시합니다.
import 'server-only';
// 서버용 Supabase 연결을 가져옵니다.
import { createClient } from '@/lib/supabase/server';
// 신고 구분 타입을 가져옵니다.
import type { ReportType } from '@/lib/supabase/database.types';
// 신고서 한 건 타입과 변환 함수를 가져옵니다.
import { toReportData, type ReportRecord } from './types';

// 신고서를 조회할 때 함께 가져올 열입니다(회사명·제출자 정보 포함).
const REPORT_SELECT = 'id, type, company_id, data, status, effective_date, created_at, rrn_masked, employee_id, employee_name, companies(name), submitter:profiles!reports_submitted_by_fkey(name, email, phone)' as const;

// DB 조회 결과 한 행을 화면용 ReportRecord 로 바꿉니다.
function toRecord(row: {
  id: number; type: ReportType; company_id: number; data: unknown; status: '접수완료' | '처리완료'; // 신고 기본 열
  effective_date: string | null; created_at: string; rrn_masked: string | null; employee_id: number | null; employee_name: string; // 날짜·근로자 열
  companies: { name: string } | null; submitter: { name: string; email: string; phone: string | null } | null; // 함께 조회한 회사·제출자
}): ReportRecord {
  // 입력값을 문자열 사전으로 바꿉니다.
  const data = toReportData(row.data as never);
  // 주민번호 원문은 DB 에 없으므로 가린 값을 대신 넣어 둡니다(엑셀·상세 표시용).
  if (row.rrn_masked && !data['주민번호']) data['주민번호'] = row.rrn_masked;
  // 성명이 비어 있으면 DB 의 근로자 성명을 넣습니다.
  if (!data['성명']) data['성명'] = row.employee_name;
  // 화면용 객체를 돌려줍니다.
  return {
    id: row.id, // 신고 번호
    type: row.type, // 신고 구분
    company: row.companies?.name ?? '', // 회원사명
    companyId: row.company_id, // 회원사 번호
    data, // 입력값
    status: row.status, // 상태
    effectiveDate: row.effective_date, // 적용일
    createdAt: row.created_at, // 제출 시각
    rrnMasked: row.rrn_masked, // 가린 주민번호
    employeeId: row.employee_id, // 근로자 번호
    submitter: row.submitter, // 제출자
  };
}

// 신고서 목록을 조회합니다. 권한(RLS) 때문에 회원은 자기 회사 것만 받습니다.
export async function listReports(opts: { type?: ReportType; companyId?: number | null; employeeId?: number; status?: string; limit?: number } = {}): Promise<ReportRecord[]> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 최신순 기본 조회를 준비합니다.
  let query = supabase.from('reports').select(REPORT_SELECT).order('created_at', { ascending: false });
  // 신고 구분 조건을 붙입니다.
  if (opts.type) query = query.eq('type', opts.type);
  // 회원사 조건을 붙입니다.
  if (opts.companyId) query = query.eq('company_id', opts.companyId);
  // 근로자 조건을 붙입니다.
  if (opts.employeeId) query = query.eq('employee_id', opts.employeeId);
  // 상태 조건을 붙입니다.
  if (opts.status === '접수완료' || opts.status === '처리완료') query = query.eq('status', opts.status);
  // 개수 제한을 붙입니다.
  if (opts.limit) query = query.limit(opts.limit);
  // 조회를 실행합니다.
  const { data, error } = await query;
  // 오류면 화면에 원인을 보여 주기 위해 던집니다.
  if (error) throw new Error(`신고내역을 불러오지 못했습니다: ${error.message}`);
  // 화면용으로 바꿔 돌려줍니다.
  return (data ?? []).map((row) => toRecord(row as never));
}

// 신고서 한 건을 조회합니다(권한이 없거나 없으면 null).
export async function getReport(id: number): Promise<ReportRecord | null> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 번호로 한 건 조회합니다.
  const { data } = await supabase.from('reports').select(REPORT_SELECT).eq('id', id).maybeSingle();
  // 있으면 화면용으로 바꿔 돌려줍니다.
  return data ? toRecord(data as never) : null;
}

// 처리 대기(접수완료) 신고 건수를 신고 구분별로 셉니다(본문 데이터는 가져오지 않아 가볍습니다).
export async function countWaitingReports(companyId: number | null): Promise<Record<ReportType, number>> {
  // Supabase 연결을 만듭니다.
  const supabase = await createClient();
  // 구분 열만 조회합니다.
  let query = supabase.from('reports').select('type').eq('status', '접수완료');
  // 회원사 조건을 붙입니다.
  if (companyId) query = query.eq('company_id', companyId);
  // 조회를 실행합니다.
  const { data, error } = await query;
  // 오류면 던집니다.
  if (error) throw new Error(`신고내역을 불러오지 못했습니다: ${error.message}`);
  // 구분별로 셉니다.
  const counts = { 입사: 0, 변경: 0, 퇴사: 0 } as Record<ReportType, number>;
  for (const row of data ?? []) counts[row.type] += 1;
  return counts;
}
