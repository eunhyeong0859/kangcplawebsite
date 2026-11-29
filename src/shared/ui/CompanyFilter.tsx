// 브라우저에서 동작하는 컴포넌트입니다(선택 시 주소 변경).
'use client';

// 주소 이동과 쿼리 읽기 훅을 가져옵니다.
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

// 관리자용 회원사 선택 상자입니다. 고르면 주소의 ?company= 값이 바뀌어 목록이 다시 조회됩니다.
export function CompanyFilter({ companies, value, allowAll = true }: { companies: { id: number; name: string }[]; value: number | null; allowAll?: boolean }) {
  // 주소 이동 도구입니다.
  const router = useRouter();
  // 현재 경로입니다.
  const pathname = usePathname();
  // 현재 쿼리값입니다.
  const params = useSearchParams();
  // 선택이 바뀌었을 때 실행합니다.
  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    // 기존 쿼리를 복사합니다.
    const next = new URLSearchParams(params.toString());
    // 값이 있으면 설정하고 '전체'면 지웁니다.
    if (e.target.value) next.set('company', e.target.value);
    // 전체 선택이면 company 조건을 없앱니다.
    else next.delete('company');
    // 새 주소로 이동합니다.
    router.push(`${pathname}?${next.toString()}`);
  }
  // 선택 상자를 그립니다.
  return (
    <select value={value ?? ''} onChange={onChange} aria-label="회원사 선택">
      {allowAll ? <option value="">전체 회원사</option> : <option value="">회원사를 선택하세요</option>}
      {/* 회원사를 선택지로 하나씩 그립니다 */}
      {companies.map((c) => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
    </select>
  );
}
