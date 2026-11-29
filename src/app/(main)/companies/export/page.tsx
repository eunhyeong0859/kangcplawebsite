// 엑셀 출력 화면을 가져옵니다.
import { ExportPage } from '@/features/companies/ExportPage';

// /companies/export 주소: 노무관리신고서 엑셀 출력(관리자 전용)입니다.
export default async function Page({ searchParams }: { searchParams: Promise<{ company?: string; status?: string }> }) {
  // 주소 쿼리값을 읽습니다.
  const { company, status } = await searchParams;
  // 화면을 그립니다.
  return <ExportPage company={company} status={status} />;
}
