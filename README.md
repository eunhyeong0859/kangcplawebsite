# 강앤파트너스 노무관리센터 (Next.js + TypeScript)

기존 바닐라 JS 체험판(`../노무관리사이트/`)을 **Next.js 16(App Router) + TypeScript + Supabase** 로 옮긴 버전입니다.
Vercel 에 배포하고, 로그인·데이터 저장은 Supabase 를 씁니다.

## 1. 폴더 구성 (기능별)

| 메뉴 | 기능 폴더 (`src/features/`) | 화면 주소 (`src/app/(main)/`) | 내용 |
|---|---|---|---|
| 근로자 관리 | `employees/` | `/employees`, `/employees/[id]`, `/employees/new`, `/employees/change` | 근로자 명부, 직접 등록·수정, **근로조건 변경신고** |
| 입사 관리 | `hiring/` | `/hiring`, `/hiring/new` | 입사신고 작성·내역, 입사 처리 대기자 |
| 퇴사 관리 | `resignation/` | `/resignation`, `/resignation/new` | 퇴사신고 작성·내역, 계약 만료 30일 이내 기간제 |
| 급여 관리 | `payroll/` | `/payroll` | 월별 급여 대장(기본급·수당·공제·실지급액) |
| 근태 관리 | `attendance/` | `/attendance` | 연차·병가·결근 등 기록, 근로자별 월 요약 |
| 회원사 관리 | `companies/` | `/companies`, `/companies/[id]`, `/companies/export` | (관리자) 회원사 등록, 가입 승인, 엑셀 출력 |

공통 코드

```
src/
├─ app/                     # 주소(라우트). 각 page.tsx 는 features 의 화면을 불러오기만 합니다.
│  ├─ (auth)/login, signup  # 로그인·회원가입
│  ├─ (main)/               # 로그인 후 화면(머리글+왼쪽 메뉴), page.tsx = 홈
│  ├─ (main)/reports/[id]   # 신고서 상세(입사·변경·퇴사 공통)
│  ├─ auth/callback         # 가입 확인 메일 링크 처리
│  └─ setup                 # 환경변수 없을 때 안내
├─ features/auth/           # 로그인 세션, 로그인·가입·로그아웃
├─ shared/report/           # 신고서 공통: 작성 폼, 엑셀 양식 모양 표, 목록, 제출·처리 액션, 메일 송부
├─ shared/ui/               # 메뉴, 패널, 회원사 선택 상자, 상태 표시
├─ lib/supabase/            # Supabase 연결(브라우저·서버·proxy), DB 타입
├─ lib/xlsx/                # 원본 양식(template-data.ts)에 값을 채워 xlsx 생성
└─ proxy.ts                 # 모든 요청 전에 로그인 세션 갱신·비로그인 차단 (Next.js 16의 middleware)
supabase/schema.sql         # DB 테이블·함수·권한
```

- 타입스크립트 코드는 한 줄마다 한국어 주석을 달았습니다. (HTML·CSS 성격의 JSX 마크업, `globals.css` 는 제외)
- 스타일은 기존 `style.css` 를 `src/app/globals.css` 로 그대로 옮기고 새 화면용 스타일만 덧붙였습니다.

## 2. 기존 기능 → 새 위치

| 기존 (app.js) | 새 위치 |
|---|---|
| 입사·변경·퇴사 신고서 작성 | `shared/report/ReportForm.tsx` (입사 관리·근로자 관리·퇴사 관리에서 사용) |
| 제출 시 원본 양식 엑셀 다운로드 | `lib/xlsx/build.ts`, 파일명 `YYMMDD-노무관리신고서(입사1)-회사명.xlsx` 동일 |
| 제출 시 메일 앱으로 담당자 메일 작성 | `shared/report/mail.ts` + `SubmittedPanel.tsx` (mailto 방식 그대로) |
| 관리자 상세(엑셀 양식 모양 표)·처리완료 | `shared/report/SheetView.tsx`, `ReportActions.tsx` |
| 관리자 엑셀 출력·붙여넣기용 복사 | `features/companies/ExportPanel.tsx` (`/companies/export`) |
| 로그인·회원가입(localStorage) | Supabase Auth (`features/auth/`), 가입 후 관리자 승인 필요 |
| 회원사 관리 | `features/companies/` (DB 저장) |

새로 생긴 것: 근로자 명부, 급여 대장, 근태 기록, 가입 승인 화면, 주민번호 원문 보기(관리자, 열람 기록 남음).

### 근로자 명부 자동 반영

1. 입사신고 제출 → 근로자가 **입사대기** 로 등록 → 관리자가 처리완료 → **재직**
2. 퇴사신고 제출(근로자 선택) → **퇴사예정** → 처리완료 → **퇴사**, 퇴사일·사유 기록
3. 근로조건 변경신고 처리완료 → 계약 만료일·급여 조건이 명부에 반영

## 3. 처음 설정하기

1. **Supabase**: 대시보드 > SQL Editor 에 `supabase/schema.sql` 전체를 붙여넣고 Run.
   기존 체험판의 schema.sql 을 이미 실행했어도 이 파일을 다시 실행하면 됩니다(여러 번 실행해도 안전).
2. **환경변수**: `.env.example` 을 `.env.local` 로 복사하고 값을 채웁니다.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` : Supabase > Project Settings > API
   - `NEXT_PUBLIC_REPORT_MAIL_TO` : 신고 메일을 받을 주소
   - `NEXT_PUBLIC_SITE_URL` : 배포 주소(가입 확인 메일 링크용)
   - service_role(secret) 키는 쓰지 않습니다. 넣지 마세요.
3. **실행**: Node.js 20 이상에서
   ```bash
   npm install
   npm run dev        # http://localhost:3000
   ```
4. **첫 관리자 지정**: 사이트에서 회원가입한 뒤 Supabase SQL Editor 에서 한 번 실행
   ```sql
   update public.profiles set role = 'admin', approved = true where email = '관리자이메일@example.com';
   ```
   이후 다른 담당자는 관리자 화면 `회원사 관리 > 가입 승인 대기` 에서 승인합니다.

## 4. Vercel 배포

1. 이 폴더를 GitHub 저장소에 올립니다(`.env.local`, `node_modules`, `.next` 는 `.gitignore` 로 제외됨).
2. Vercel > Add New > Project > 저장소 선택. Framework 는 Next.js 로 자동 인식됩니다.
3. Environment Variables 에 위 2번의 4개 값을 등록하고 Deploy.
   `NEXT_PUBLIC_SITE_URL` 은 배포 주소(예: `https://xxx.vercel.app`)로 넣습니다.
4. Supabase > Authentication > URL Configuration 에서 Site URL 과 Redirect URLs 에 배포 주소와
   `https://배포주소/auth/callback` 을 추가합니다.

## 5. 메일 송부 기능과의 관계

'제출 시 담당자 메일로 송부하기' 기능은 지금처럼 **mailto(메일 앱 열기) + 엑셀 직접 첨부** 방식입니다.
관련 코드는 `src/shared/report/mail.ts` 한 곳에 모았습니다. 나중에 자동 발송(첨부 포함)으로 바꿀 때는
서버 Route Handler(예: `src/app/api/report-mail/route.ts`)를 만들고 `openMail()` 이 그 API 를 부르도록 바꾸면 됩니다.

## 6. 확인한 것 / 한계

- `npm run typecheck`, `npm run build` 통과 (Next.js 16.4.6).
- `schema.sql` 을 Supabase 를 흉내 낸 로컬 PostgreSQL 16 에서 새 DB·기존 스키마 DB·재실행 모두 오류 없이 실행.
  회사 간 데이터 차단, 회원의 근로자 삭제·주민번호 원문 조회 차단, 입사→재직, 변경 반영, 퇴사 반영, 열람 기록을 확인했습니다.
- 생성된 엑셀을 열어 입사 16행·퇴사 14행에 값이 원본 열 위치대로 들어가는 것을 확인했습니다.
- 실제 Supabase(인증 서버·PostgREST)에 연결한 화면 동작은 아직 **확인 필요** 입니다.
