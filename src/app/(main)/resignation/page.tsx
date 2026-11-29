// 퇴사 관리 화면을 가져옵니다.
import { ResignationPage } from '@/features/resignation/ResignationPage';

// /resignation 주소: 퇴사 관리입니다.
export default async function Page({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { company } = await searchParams;
  // 화면을 그립니다.
  return <ResignationPage company={company} />;
}
