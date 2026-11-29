// 근로자 관리 목록 화면을 가져옵니다.
import { EmployeesPage } from '@/features/employees/EmployeesPage';

// /employees 주소: 근로자 관리 목록입니다.
export default async function Page({ searchParams }: { searchParams: Promise<{ company?: string; status?: string; q?: string }> }) {
  // 주소 쿼리값을 읽어 화면에 넘깁니다.
  return <EmployeesPage searchParams={await searchParams} />;
}
