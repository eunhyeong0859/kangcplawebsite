// 회원사 상세 화면을 가져옵니다.
import { CompanyDetailPage } from '@/features/companies/CompanyDetailPage';

// /companies/123 주소: 회원사 상세(관리자 전용)입니다.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  // 주소의 번호를 읽습니다.
  const { id } = await params;
  // 화면을 그립니다.
  return <CompanyDetailPage id={Number(id)} />;
}
