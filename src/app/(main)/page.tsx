// 페이지 이동 링크 컴포넌트를 가져옵니다.
import Link from 'next/link';
// 세션 확인 함수를 가져옵니다.
import { requireSession } from '@/features/auth/session';
// 근로자 목록 함수를 가져옵니다.
import { listEmployees } from '@/features/employees/queries';
// 신고서 조회 함수를 가져옵니다.
import { listReports } from '@/shared/report/queries';
// 신고내역 표를 가져옵니다.
import { ReportTable } from '@/shared/report/ReportTable';
// 패널 컴포넌트를 가져옵니다.
import { Reveal } from '@/components/Reveal';
import { Panel } from '@/shared/ui/Panel';
// 신고 구분 관련 상수를 가져옵니다.
import { REPORT_DESCRIPTIONS, REPORT_NEW_PATH, REPORT_TYPES } from '@/shared/constants';

// 관리자가 타일을 눌렀을 때 갈 목록 주소입니다.
const LIST_PATH = { 입사: '/hiring', 변경: '/employees', 퇴사: '/resignation' } as const;

// 홈(대시보드) 화면입니다.
export default async function HomePage() {
  // 로그인 정보를 가져옵니다.
  const session = await requireSession();
  // 회원은 자기 회사만, 관리자는 전체를 봅니다.
  const companyId = session.isAdmin ? null : session.profile.company_id;
  // 최근 신고, 처리 대기 신고, 재직 근로자를 동시에 가져옵니다.
  const [recent, waiting, employees] = await Promise.all([
    listReports({ companyId, limit: 5 }), // 최근 5건
    listReports({ companyId, status: '접수완료' }), // 처리 대기
    listEmployees({ companyId, statuses: ['입사대기', '재직', '퇴사예정'] }), // 재직 근로자
  ]);
  // 화면을 그립니다.
  return (
    <>
      <small className="muted">{session.isAdmin ? 'Administrator' : 'Member'} — Home</small>
      <Reveal>
        <h1>{session.isAdmin ? '회원사 신고 현황' : '노무관리 신고센터'}</h1>
        <p>필요한 업무를 선택해 주세요.</p>
      </Reveal>
      <Reveal delay={80}>
        <div className="tiles">
          {/* 입사·변경·퇴사 항목을 하나씩 그립니다 */}
          {REPORT_TYPES.map((t, i) => (
            <Link key={t} className="tile" href={session.isAdmin ? LIST_PATH[t] : REPORT_NEW_PATH[t]}>
              <span className="no">{String(i + 1).padStart(2, '0')}</span>
              <span className="arrow" aria-hidden>↗</span>
              <b>{t}신고{session.isAdmin ? ` · ${waiting.filter((r) => r.type === t).length}건 대기` : ''}</b>
              <small>{REPORT_DESCRIPTIONS[t]}</small>
            </Link>
          ))}
        </div>
      </Reveal>
      <Reveal delay={120}>
        <div className="stats">
          <div className="stat"><small>재직 근로자</small><b>{employees.filter((e) => e.status === '재직').length}명</b></div>
          <div className="stat"><small>입사 처리 대기</small><b>{employees.filter((e) => e.status === '입사대기').length}명</b></div>
          <div className="stat"><small>퇴사 처리 대기</small><b>{employees.filter((e) => e.status === '퇴사예정').length}명</b></div>
          <div className="stat"><small>처리 대기 신고</small><b>{waiting.length}건</b></div>
        </div>
      </Reveal>
      <Reveal>
        <Panel title="최근 제출내역"><ReportTable reports={recent} showCompany={session.isAdmin} /></Panel>
      </Reveal>
    </>
  );
}
