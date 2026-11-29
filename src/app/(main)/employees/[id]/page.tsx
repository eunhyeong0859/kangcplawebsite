// 근로자 상세 화면을 가져옵니다.
import { EmployeeDetailPage } from '@/features/employees/EmployeeDetailPage';

// /employees/123 주소: 근로자 상세입니다.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  // 주소의 번호를 읽습니다.
  const { id } = await params;
  // 상세 화면을 그립니다.
  return <EmployeeDetailPage id={Number(id)} />;
}
