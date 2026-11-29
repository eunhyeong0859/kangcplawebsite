// 퇴사신고서 작성 화면을 가져옵니다.
import { NewResignationPage } from '@/features/resignation/NewResignationPage';

// /resignation/new 주소: 퇴사신고서 작성입니다.
export default async function Page({ searchParams }: { searchParams: Promise<{ employee?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { employee } = await searchParams;
  // 화면을 그립니다.
  return <NewResignationPage employee={employee} />;
}
