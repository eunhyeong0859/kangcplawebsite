-- RLS 정책 성능 개선: is_admin()/my_company()/auth.uid() 를 (select ...) 로 감싸 행마다가 아니라 쿼리당 한 번만 실행되게 합니다.
-- 권한 규칙 자체는 바뀌지 않습니다.

drop policy if exists companies_read on public.companies;
create policy companies_read  on public.companies for select to authenticated using (true);

drop policy if exists companies_admin on public.companies;
create policy companies_admin on public.companies for all    to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists profiles_read on public.profiles;
create policy profiles_read  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists profiles_admin on public.profiles;
create policy profiles_admin on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists reports_read on public.reports;
create policy reports_read  on public.reports for select to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()));

drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists rrn_log_admin on public.rrn_access_log;
create policy rrn_log_admin on public.rrn_access_log for select to authenticated
  using ((select public.is_admin()));

drop policy if exists employees_read on public.employees;
create policy employees_read   on public.employees for select to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()));

drop policy if exists employees_insert on public.employees;
create policy employees_insert on public.employees for insert to authenticated
  with check ((select public.is_admin()) or company_id = (select public.my_company()));

drop policy if exists employees_update on public.employees;
create policy employees_update on public.employees for update to authenticated
  using ((select public.is_admin()) or company_id = (select public.my_company()))
  with check ((select public.is_admin()) or company_id = (select public.my_company()));

drop policy if exists employees_delete on public.employees;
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
