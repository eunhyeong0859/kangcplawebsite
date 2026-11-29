// 브라우저에서 동작하는 컴포넌트입니다(현재 주소 확인).
'use client';

// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 현재 주소를 알려 주는 훅을 가져옵니다.
import { usePathname } from 'next/navigation';

// 왼쪽 메뉴 항목 목록입니다. adminOnly 는 관리자에게만 보입니다.
const MENU: { href: string; label: string; adminOnly?: boolean }[] = [
  { href: '/', label: '홈' }, // 대시보드
  { href: '/employees', label: '근로자 관리' }, // features/employees
  { href: '/hiring', label: '입사 관리' }, // features/hiring
  { href: '/resignation', label: '퇴사 관리' }, // features/resignation
  { href: '/payroll', label: '급여 관리' }, // features/payroll
  { href: '/attendance', label: '근태 관리' }, // features/attendance
  { href: '/companies', label: '회원사 관리', adminOnly: true }, // features/companies
];

// 왼쪽 메뉴입니다. 지금 보고 있는 메뉴를 굵게 표시합니다.
export function Nav({ isAdmin }: { isAdmin: boolean }) {
  // 현재 주소입니다.
  const pathname = usePathname();
  // 메뉴를 그립니다.
  return (
    <aside id="nav">
      {/* 권한에 맞는 메뉴만 골라 그립니다 */}
      {MENU.filter((m) => isAdmin || !m.adminOnly).map((m) => {
        // 홈은 정확히 '/' 일 때만, 나머지는 하위 주소까지 활성으로 봅니다.
        const active = m.href === '/' ? pathname === '/' : pathname.startsWith(m.href);
        // 메뉴 링크를 그립니다.
        return (
          <Link key={m.href} href={m.href} className={active ? 'active' : ''}>
            {m.label}
          </Link>
        );
      })}
    </aside>
  );
}
