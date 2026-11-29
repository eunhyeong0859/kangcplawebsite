-- ============================================================
-- 강앤파트너스 노무관리센터 · Supabase 스키마 (Next.js 버전)
-- 사용법: Supabase 대시보드 > SQL Editor > New query 에 전체 붙여넣고 Run
-- 여러 번 실행해도 안전하도록 작성했습니다(이미 있는 것은 건너뜀).
-- 기존 노무관리사이트/supabase/schema.sql 을 이미 실행했어도 이 파일을 그대로 다시 실행하면 됩니다.
-- 추가된 것: 근로자(employees), 급여(payroll), 근태(attendance) 테이블,
--           신고서 ↔ 근로자 연결(reports.employee_id), 처리완료 시 근로자 상태 자동 반영
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- ── 1. 회원사 ───────────────────────────────────────────────
create table if not exists public.companies (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  created_at  timestamptz not null default now()
);

-- ── 2. 회원(담당자) 정보: auth.users 와 1:1 ─────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  company_id  bigint references public.companies (id),
  name        text not null default '',
  email       text not null,
  phone       text,
  role        text not null default 'member' check (role in ('member', 'admin')),
  approved    boolean not null default false,   -- 관리자가 승인해야 신고 제출·조회 가능
  created_at  timestamptz not null default now()
);

-- ── 3. 신고서 ───────────────────────────────────────────────
create table if not exists public.reports (
  id              bigint generated always as identity primary key,
  company_id      bigint not null references public.companies (id),
  submitted_by    uuid not null references public.profiles (id),
  type            text not null check (type in ('입사', '변경', '퇴사')),
  employee_name   text not null,
  effective_date  date,                       -- 입사일 / 변경일 / 마지막 근로일
  data            jsonb not null default '{}', -- 주민번호를 뺀 신고서 입력값 전체
  rrn_enc         bytea,                      -- 주민번호(암호화)
  rrn_masked      text,                       -- 900101-1****** (목록 표시용)
  status          text not null default '접수완료' check (status in ('접수완료', '처리완료')),
  created_at      timestamptz not null default now(),
  processed_at    timestamptz,
  processed_by    uuid references public.profiles (id)
);
create index if not exists reports_company_idx on public.reports (company_id, created_at desc);

-- ── 4. 주민번호 열람 기록 ───────────────────────────────────
create table if not exists public.rrn_access_log (
  id          bigint generated always as identity primary key,
  report_id   bigint not null references public.reports (id) on delete cascade,
  viewer      uuid not null references public.profiles (id),
  viewed_at   timestamptz not null default now()
);

-- ── 5. 주민번호 암호화 키 (Supabase Vault에 자동 생성) ──────
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'rrn_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'base64'), 'rrn_key',
                                '주민번호 암호화 키 - 삭제하면 기존 주민번호 복호화 불가');
  end if;
end $$;

-- ── 6. 함수 ────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved);
$$;

create or replace function public.my_company()
returns bigint language sql stable security definer set search_path = '' as $$
  select company_id from public.profiles where id = auth.uid() and approved;
$$;

-- 회원가입 시 profiles 자동 생성 (가입 화면에서 company, name, phone 을 metadata 로 전달)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  cname text := trim(coalesce(new.raw_user_meta_data ->> 'company', ''));
  cid   bigint;
begin
  if cname <> '' then
    insert into public.companies (name) values (cname) on conflict (name) do nothing;
    select id into cid from public.companies where name = cname;
  end if;
  insert into public.profiles (id, company_id, name, email, phone)
  values (new.id, cid, coalesce(new.raw_user_meta_data ->> 'name', ''), new.email,
          new.raw_user_meta_data ->> 'phone');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 주민번호 원문 조회: 관리자만, 조회할 때마다 열람 기록 남김
create or replace function public.get_rrn(p_report_id bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare
  k   text;
  enc bytea;
  rrn text;
begin
  if not public.is_admin() then
    raise exception '관리자만 주민번호를 볼 수 있습니다.';
  end if;
  select rrn_enc into enc from public.reports where id = p_report_id;
  if enc is null then return null; end if;
  select decrypted_secret into k from vault.decrypted_secrets where name = 'rrn_key';
  rrn := extensions.pgp_sym_decrypt(enc, k);
  insert into public.rrn_access_log (report_id, viewer) values (p_report_id, auth.uid());
  return substr(rrn, 1, 6) || '-' || substr(rrn, 7);
end $$;

revoke all on function public.get_rrn(bigint) from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.get_rrn(bigint) to authenticated;

-- ── 7. 접근 권한 (RLS) ─────────────────────────────────────
alter table public.companies      enable row level security;
alter table public.profiles       enable row level security;
alter table public.reports        enable row level security;
alter table public.rrn_access_log enable row level security;

-- 회원사: 로그인한 사람은 목록 조회, 관리자만 추가·수정
drop policy if exists companies_read  on public.companies;
drop policy if exists companies_admin on public.companies;
create policy companies_read  on public.companies for select to authenticated using (true);
create policy companies_admin on public.companies for all    to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 회원 정보: 본인 것만 조회, 관리자는 전체 조회·승인·권한 변경
drop policy if exists profiles_read  on public.profiles;
drop policy if exists profiles_admin on public.profiles;
create policy profiles_read  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_admin on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 신고서: 회원은 자기 회사 것만 조회, 관리자는 전체 조회·처리완료. 제출은 submit_report 함수로만.
drop policy if exists reports_read  on public.reports;
drop policy if exists reports_admin on public.reports;
create policy reports_read  on public.reports for select to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()));
create policy reports_admin on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 열람 기록: 관리자만 조회
drop policy if exists rrn_log_admin on public.rrn_access_log;
create policy rrn_log_admin on public.rrn_access_log for select to authenticated
  using ((select public.is_admin()));

-- 암호문 열(rrn_enc)은 화면에서 아예 읽을 수 없게 열 단위로 막음
revoke all on public.reports from anon, authenticated;
grant select (id, company_id, submitted_by, type, employee_name, effective_date, data,
              rrn_masked, status, created_at, processed_at, processed_by)
  on public.reports to authenticated;
grant update (status, processed_at, processed_by) on public.reports to authenticated;
revoke all on public.rrn_access_log from anon;
revoke all on public.companies, public.profiles from anon;
revoke insert, delete on public.profiles from authenticated;
revoke update on public.profiles from authenticated;
grant update (approved, role, company_id) on public.profiles to authenticated;
grant select on public.companies, public.profiles, public.rrn_access_log to authenticated;
grant insert, update, delete on public.companies to authenticated;

-- ── 8. 관리자 지정 (은형님 계정으로 사이트에서 가입한 뒤, 이메일을 바꿔 한 번 실행) ──
-- update public.profiles set role = 'admin', approved = true where email = '관리자이메일@example.com';

-- ============================================================
-- 9. Next.js 버전 추가분: 근로자 · 급여 · 근태
-- ============================================================

-- ── 9-1. 회원사 부가 정보 ──────────────────────────────────
alter table public.companies add column if not exists biz_no        text;  -- 사업자등록번호
alter table public.companies add column if not exists contact_email text;  -- 회원사 대표 메일
alter table public.companies add column if not exists memo          text;  -- 관리자 메모

-- ── 9-2. 근로자 명부 ───────────────────────────────────────
create table if not exists public.employees (
  id             bigint generated always as identity primary key,
  company_id     bigint not null references public.companies (id),
  name           text not null,
  rrn_masked     text,                               -- 900101-1****** (원문은 입사신고서에 암호화 보관)
  status         text not null default '재직'
                 check (status in ('입사대기', '재직', '퇴사예정', '퇴사')),
  hire_date      date,
  resign_date    date,
  resign_reason  text,
  position       text,                               -- 직위
  department     text,                               -- 부서
  work_place     text,                               -- 근무장소
  job            text,                               -- 업무내용
  fixed_term     boolean not null default false,     -- 기간제 여부
  contract_end   date,                               -- 계약 만료일
  pay_mode       text,                               -- 급여운영 방식
  pay_type       text,                               -- 월급제/일급제/시급제
  pay_total      bigint,                             -- 급여 총액
  phone          text,
  memo           text,
  created_at     timestamptz not null default now()
);
create index if not exists employees_company_idx on public.employees (company_id, status);

-- 신고서에 근로자 연결 열 추가
alter table public.reports add column if not exists employee_id bigint references public.employees (id);

-- ── 9-3. 급여 대장 (월별) ──────────────────────────────────
create table if not exists public.payroll (
  id            bigint generated always as identity primary key,
  company_id    bigint not null references public.companies (id),
  employee_id   bigint not null references public.employees (id) on delete cascade,
  pay_month     date not null,                       -- 귀속월(매월 1일로 저장)
  base_pay      bigint not null default 0,           -- 기본급
  overtime_pay  bigint not null default 0,           -- 연장·야간·휴일수당
  other_pay     bigint not null default 0,           -- 기타 수당(식대 등)
  deductions    bigint not null default 0,           -- 공제 합계(4대보험·세금)
  net_pay       bigint generated always as (base_pay + overtime_pay + other_pay - deductions) stored,
  paid_on       date,                                -- 지급일
  memo          text,
  created_by    uuid default auth.uid() references public.profiles (id),
  created_at    timestamptz not null default now(),
  unique (employee_id, pay_month)
);
create index if not exists payroll_company_idx on public.payroll (company_id, pay_month desc);

-- ── 9-4. 근태 기록 (일별) ──────────────────────────────────
create table if not exists public.attendance (
  id            bigint generated always as identity primary key,
  company_id    bigint not null references public.companies (id),
  employee_id   bigint not null references public.employees (id) on delete cascade,
  work_date     date not null,
  kind          text not null check (kind in ('출근', '연차', '반차', '병가', '결근', '지각', '조퇴', '외근', '기타')),
  hours         numeric(4, 1),                       -- 근무(또는 사용) 시간
  memo          text,
  created_by    uuid default auth.uid() references public.profiles (id),
  created_at    timestamptz not null default now()
);
create index if not exists attendance_company_idx on public.attendance (company_id, work_date desc);

-- ── 9-5. 급여·근태의 회사는 근로자의 회사로 자동 지정 (다른 회사 근로자에 기록하는 것 방지) ──
create or replace function public.set_company_from_employee()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select company_id into new.company_id from public.employees where id = new.employee_id;
  if new.company_id is null then
    raise exception '근로자를 찾을 수 없습니다.';
  end if;
  return new;
end $$;

drop trigger if exists payroll_set_company on public.payroll;
create trigger payroll_set_company before insert or update on public.payroll
  for each row execute function public.set_company_from_employee();
drop trigger if exists attendance_set_company on public.attendance;
create trigger attendance_set_company before insert or update on public.attendance
  for each row execute function public.set_company_from_employee();

-- ── 9-6. 신고 제출 (근로자 연결 버전) ──────────────────────
-- 입사: 근로자 명부에 '입사대기'로 추가 / 퇴사: 연결된 근로자를 '퇴사예정'으로 변경
drop function if exists public.submit_report(text, text, date, jsonb, text);
create or replace function public.submit_report(
  p_type text, p_employee_name text, p_effective_date date, p_data jsonb,
  p_rrn text default null, p_employee_id bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me     public.profiles;
  k      text;
  rrn    text := nullif(regexp_replace(coalesce(p_rrn, ''), '[^0-9]', '', 'g'), '');
  masked text;
  eid    bigint := p_employee_id;
  rid    bigint;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or not me.approved or me.company_id is null then
    raise exception '관리자 승인 후 제출할 수 있습니다.';
  end if;
  if rrn is not null and rrn !~ '^\d{13}$' then
    raise exception '주민번호 형식이 올바르지 않습니다.';
  end if;
  if eid is not null and not exists (select 1 from public.employees where id = eid and company_id = me.company_id) then
    raise exception '우리 회사 근로자만 선택할 수 있습니다.';
  end if;
  masked := case when rrn is null then null else substr(rrn, 1, 6) || '-' || substr(rrn, 7, 1) || '******' end;

  if p_type = '입사' then
    insert into public.employees (company_id, name, rrn_masked, status, hire_date, position, department,
                                  work_place, job, fixed_term, contract_end, pay_mode, pay_type, pay_total)
    values (me.company_id, p_employee_name, masked, '입사대기', p_effective_date,
            p_data ->> '직위', p_data ->> '부서', p_data ->> '근무장소', p_data ->> '업무내용',
            coalesce(p_data ->> '기간제 여부', '') = '○',
            nullif(p_data ->> '계약 만료일', '')::date,
            p_data ->> '급여운영 방식', p_data ->> '급여제',
            nullif(regexp_replace(coalesce(p_data ->> '급여 총액', ''), '[^0-9]', '', 'g'), '')::bigint)
    returning id into eid;
  elsif p_type = '퇴사' and eid is not null then
    update public.employees set status = '퇴사예정' where id = eid;
  end if;

  select decrypted_secret into k from vault.decrypted_secrets where name = 'rrn_key';
  insert into public.reports (company_id, submitted_by, type, employee_name, effective_date,
                              data, rrn_enc, rrn_masked, employee_id)
  values (me.company_id, me.id, p_type, p_employee_name, p_effective_date,
          coalesce(p_data, '{}') - '주민번호',
          case when rrn is null then null else extensions.pgp_sym_encrypt(rrn, k) end,
          masked, eid)
  returning id into rid;
  return rid;
end $$;

revoke all on function public.submit_report(text, text, date, jsonb, text, bigint) from public, anon;
grant execute on function public.submit_report(text, text, date, jsonb, text, bigint) to authenticated;
revoke all on function public.set_company_from_employee() from public, anon, authenticated;

-- ── 9-7. 처리완료 시 근로자 명부 자동 반영 ─────────────────
create or replace function public.apply_processed_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = '처리완료' and old.status is distinct from '처리완료' and new.employee_id is not null then
    if new.type = '입사' then
      update public.employees set status = '재직' where id = new.employee_id and status = '입사대기';
    elsif new.type = '퇴사' then
      update public.employees
         set status = '퇴사', resign_date = new.effective_date, resign_reason = new.data ->> '퇴사사유'
       where id = new.employee_id;
    elsif new.type = '변경' then
      update public.employees set
        contract_end = coalesce(nullif(new.data ->> '변경된 계약 만료일', '')::date, contract_end),
        pay_mode     = coalesce(nullif(new.data ->> '급여운영 방식', ''), pay_mode),
        pay_type     = coalesce(nullif(new.data ->> '급여제', ''), pay_type),
        pay_total    = coalesce(nullif(regexp_replace(coalesce(new.data ->> '급여 총액', ''), '[^0-9]', '', 'g'), '')::bigint, pay_total)
       where id = new.employee_id;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.apply_processed_report() from public, anon, authenticated;

drop trigger if exists reports_processed on public.reports;
create trigger reports_processed after update of status on public.reports
  for each row execute function public.apply_processed_report();

-- ── 9-8. 접근 권한 (RLS): 자기 회사 것만, 관리자는 전체 ────
alter table public.employees  enable row level security;
alter table public.payroll    enable row level security;
alter table public.attendance enable row level security;

-- 근로자: 조회·등록·수정은 자기 회사, 삭제는 관리자만 (급여·근태 기록이 함께 지워지므로)
drop policy if exists employees_rw     on public.employees;
drop policy if exists employees_read   on public.employees;
drop policy if exists employees_insert on public.employees;
drop policy if exists employees_update on public.employees;
drop policy if exists employees_delete on public.employees;
create policy employees_read   on public.employees for select to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()));
create policy employees_insert on public.employees for insert to authenticated
  with check ((select public.is_admin()) or company_id = (select public.my_company()));
create policy employees_update on public.employees for update to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()))
  with check ((select public.is_admin()) or company_id = (select public.my_company()));
create policy employees_delete on public.employees for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists payroll_rw on public.payroll;
create policy payroll_rw on public.payroll for all to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()))
  with check ((select public.is_admin()) or company_id = (select public.my_company()));

drop policy if exists attendance_rw on public.attendance;
create policy attendance_rw on public.attendance for all to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()))
  with check ((select public.is_admin()) or company_id = (select public.my_company()));

revoke all on public.employees, public.payroll, public.attendance from anon;
grant select, insert, update, delete on public.employees, public.payroll, public.attendance to authenticated;

-- reports 열 단위 권한에 employee_id 조회 추가
grant select (employee_id) on public.reports to authenticated;
