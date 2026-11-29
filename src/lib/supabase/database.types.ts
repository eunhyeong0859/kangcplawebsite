// Supabase 테이블 구조를 TypeScript 타입으로 옮겨 적은 파일입니다(supabase/schema.sql 과 일치해야 합니다).
// 스키마를 바꾸면 `npx supabase gen types typescript --project-id <ID>` 로 다시 생성해 덮어써도 됩니다.

// JSON 열(data jsonb)에 들어갈 수 있는 값의 타입입니다.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// 신고 구분(입사·변경·퇴사)입니다.
export type ReportType = '입사' | '변경' | '퇴사';
// 신고 처리 상태입니다.
export type ReportStatus = '접수완료' | '처리완료';
// 회원 권한(일반 회원사 담당자 / 관리자)입니다.
export type Role = 'member' | 'admin';
// 근로자 재직 상태입니다.
export type EmployeeStatus = '입사대기' | '재직' | '퇴사예정' | '퇴사';
// 근태 구분입니다.
export type AttendanceKind = '출근' | '연차' | '반차' | '병가' | '결근' | '지각' | '조퇴' | '외근' | '기타';

// Supabase 클라이언트에 넘기는 전체 데이터베이스 타입입니다.
export type Database = {
  // PostgREST 버전 정보(supabase-js 타입 추론용)입니다.
  __InternalSupabase: { PostgrestVersion: '12' };
  // public 스키마 정의입니다.
  public: {
    // 테이블 목록입니다.
    Tables: {
      // 회원사 테이블입니다.
      companies: {
        // 조회 시 한 행의 모양입니다.
        Row: {
          id: number; // 회원사 번호
          name: string; // 회원사명
          biz_no: string | null; // 사업자등록번호
          contact_email: string | null; // 대표 메일
          memo: string | null; // 관리자 메모
          created_at: string; // 등록 시각
        };
        // 추가 시 넣을 값의 모양입니다.
        Insert: { name: string; biz_no?: string | null; contact_email?: string | null; memo?: string | null };
        // 수정 시 넣을 값의 모양입니다.
        Update: { name?: string; biz_no?: string | null; contact_email?: string | null; memo?: string | null };
        // 다른 테이블과의 관계(없음)입니다.
        Relationships: [];
      };
      // 회원(담당자) 정보 테이블입니다.
      profiles: {
        // 조회 시 한 행의 모양입니다.
        Row: {
          id: string; // auth.users 의 사용자 ID
          company_id: number | null; // 소속 회원사
          name: string; // 담당자 성명
          email: string; // 이메일
          phone: string | null; // 연락처
          role: Role; // 권한
          approved: boolean; // 관리자 승인 여부
          created_at: string; // 가입 시각
        };
        // 프로필은 가입 트리거가 만들므로 화면에서 직접 추가하지 않습니다.
        Insert: never;
        // 관리자가 바꿀 수 있는 열만 허용합니다.
        Update: { approved?: boolean; role?: Role; company_id?: number | null };
        // 회원사와의 관계입니다.
        Relationships: [
          {
            foreignKeyName: 'profiles_company_id_fkey'; // 외래키 이름
            columns: ['company_id']; // 이 테이블의 열
            isOneToOne: false; // 여러 명이 한 회사에 속함
            referencedRelation: 'companies'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
        ];
      };
      // 신고서 테이블입니다.
      reports: {
        // 조회 시 한 행의 모양입니다(암호화된 주민번호 열은 권한상 읽을 수 없어 뺐습니다).
        Row: {
          id: number; // 신고 번호
          company_id: number; // 회원사
          submitted_by: string; // 제출한 담당자
          type: ReportType; // 신고 구분
          employee_name: string; // 근로자 성명
          effective_date: string | null; // 적용일(입사일·변경일·마지막 근로일)
          data: Json; // 신고서 입력값 전체(주민번호 제외)
          rrn_masked: string | null; // 가린 주민번호
          status: ReportStatus; // 처리 상태
          created_at: string; // 제출 시각
          processed_at: string | null; // 처리완료 시각
          processed_by: string | null; // 처리한 관리자
          employee_id: number | null; // 연결된 근로자
        };
        // 신고서는 submit_report 함수로만 추가합니다.
        Insert: never;
        // 관리자가 바꿀 수 있는 열만 허용합니다.
        Update: { status?: ReportStatus; processed_at?: string | null; processed_by?: string | null };
        // 다른 테이블과의 관계입니다.
        Relationships: [
          {
            foreignKeyName: 'reports_company_id_fkey'; // 회원사 외래키
            columns: ['company_id']; // 이 테이블의 열
            isOneToOne: false; // 한 회사에 여러 신고
            referencedRelation: 'companies'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
          {
            foreignKeyName: 'reports_submitted_by_fkey'; // 제출자 외래키
            columns: ['submitted_by']; // 이 테이블의 열
            isOneToOne: false; // 한 담당자가 여러 신고
            referencedRelation: 'profiles'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
          {
            foreignKeyName: 'reports_processed_by_fkey'; // 처리자 외래키
            columns: ['processed_by']; // 이 테이블의 열
            isOneToOne: false; // 한 관리자가 여러 신고 처리
            referencedRelation: 'profiles'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
          {
            foreignKeyName: 'reports_employee_id_fkey'; // 근로자 외래키
            columns: ['employee_id']; // 이 테이블의 열
            isOneToOne: false; // 한 근로자에 여러 신고
            referencedRelation: 'employees'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
        ];
      };
      // 근로자 명부 테이블입니다.
      employees: {
        // 조회 시 한 행의 모양입니다.
        Row: {
          id: number; // 근로자 번호
          company_id: number; // 회원사
          name: string; // 성명
          rrn_masked: string | null; // 가린 주민번호
          status: EmployeeStatus; // 재직 상태
          hire_date: string | null; // 입사일
          resign_date: string | null; // 퇴사일
          resign_reason: string | null; // 퇴사사유
          position: string | null; // 직위
          department: string | null; // 부서
          work_place: string | null; // 근무장소
          job: string | null; // 업무내용
          fixed_term: boolean; // 기간제 여부
          contract_end: string | null; // 계약 만료일
          pay_mode: string | null; // 급여운영 방식
          pay_type: string | null; // 급여제
          pay_total: number | null; // 급여 총액
          phone: string | null; // 연락처
          memo: string | null; // 메모
          created_at: string; // 등록 시각
        };
        // 추가 시 넣을 값의 모양입니다(성명·회사만 필수).
        Insert: Partial<Omit<Database['public']['Tables']['employees']['Row'], 'id' | 'created_at'>> & {
          company_id: number; // 회원사
          name: string; // 성명
        };
        // 수정 시 넣을 값의 모양입니다.
        Update: Partial<Omit<Database['public']['Tables']['employees']['Row'], 'id' | 'created_at'>>;
        // 회원사와의 관계입니다.
        Relationships: [
          {
            foreignKeyName: 'employees_company_id_fkey'; // 회원사 외래키
            columns: ['company_id']; // 이 테이블의 열
            isOneToOne: false; // 한 회사에 여러 근로자
            referencedRelation: 'companies'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
        ];
      };
      // 월별 급여 대장 테이블입니다.
      payroll: {
        // 조회 시 한 행의 모양입니다.
        Row: {
          id: number; // 급여 기록 번호
          company_id: number; // 회원사(근로자 회사로 자동 지정)
          employee_id: number; // 근로자
          pay_month: string; // 귀속월(YYYY-MM-01)
          base_pay: number; // 기본급
          overtime_pay: number; // 연장·야간·휴일수당
          other_pay: number; // 기타 수당
          deductions: number; // 공제 합계
          net_pay: number; // 실지급액(자동 계산)
          paid_on: string | null; // 지급일
          memo: string | null; // 메모
          created_by: string | null; // 작성자
          created_at: string; // 작성 시각
        };
        // 추가 시 넣을 값의 모양입니다(회사는 트리거가 채웁니다).
        Insert: {
          employee_id: number; // 근로자
          pay_month: string; // 귀속월
          base_pay?: number; // 기본급
          overtime_pay?: number; // 수당
          other_pay?: number; // 기타 수당
          deductions?: number; // 공제
          paid_on?: string | null; // 지급일
          memo?: string | null; // 메모
          company_id?: number; // 회원사(생략 가능)
        };
        // 수정 시 넣을 값의 모양입니다.
        Update: Partial<Database['public']['Tables']['payroll']['Insert']>;
        // 근로자와의 관계입니다.
        Relationships: [
          {
            foreignKeyName: 'payroll_employee_id_fkey'; // 근로자 외래키
            columns: ['employee_id']; // 이 테이블의 열
            isOneToOne: false; // 한 근로자에 여러 달
            referencedRelation: 'employees'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
        ];
      };
      // 일별 근태 기록 테이블입니다.
      attendance: {
        // 조회 시 한 행의 모양입니다.
        Row: {
          id: number; // 근태 기록 번호
          company_id: number; // 회원사(근로자 회사로 자동 지정)
          employee_id: number; // 근로자
          work_date: string; // 일자
          kind: AttendanceKind; // 구분
          hours: number | null; // 시간
          memo: string | null; // 메모
          created_by: string | null; // 작성자
          created_at: string; // 작성 시각
        };
        // 추가 시 넣을 값의 모양입니다.
        Insert: {
          employee_id: number; // 근로자
          work_date: string; // 일자
          kind: AttendanceKind; // 구분
          hours?: number | null; // 시간
          memo?: string | null; // 메모
          company_id?: number; // 회원사(생략 가능)
        };
        // 수정 시 넣을 값의 모양입니다.
        Update: Partial<Database['public']['Tables']['attendance']['Insert']>;
        // 근로자와의 관계입니다.
        Relationships: [
          {
            foreignKeyName: 'attendance_employee_id_fkey'; // 근로자 외래키
            columns: ['employee_id']; // 이 테이블의 열
            isOneToOne: false; // 한 근로자에 여러 날
            referencedRelation: 'employees'; // 참조 테이블
            referencedColumns: ['id']; // 참조 열
          },
        ];
      };
    };
    // 뷰는 없습니다.
    Views: { [_ in never]: never };
    // 데이터베이스 함수(RPC) 목록입니다.
    Functions: {
      // 신고서 제출 함수입니다.
      submit_report: {
        // 함수에 넘기는 인자입니다.
        Args: {
          p_type: ReportType; // 신고 구분
          p_employee_name: string; // 근로자 성명
          p_effective_date: string | null; // 적용일
          p_data: Json; // 입력값 전체
          p_rrn?: string | null; // 주민번호(암호화되어 저장)
          p_employee_id?: number | null; // 연결할 근로자
        };
        // 새 신고 번호를 돌려줍니다.
        Returns: number;
      };
      // 주민번호 원문 조회 함수(관리자 전용)입니다.
      get_rrn: { Args: { p_report_id: number }; Returns: string | null };
      // 관리자 여부 확인 함수입니다.
      is_admin: { Args: Record<string, never>; Returns: boolean };
      // 내 회원사 번호 확인 함수입니다.
      my_company: { Args: Record<string, never>; Returns: number | null };
    };
    // 열거형은 없습니다.
    Enums: { [_ in never]: never };
    // 복합 타입은 없습니다.
    CompositeTypes: { [_ in never]: never };
  };
};

// 테이블 이름으로 조회 행 타입을 꺼내는 도우미 타입입니다.
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
