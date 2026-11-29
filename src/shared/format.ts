// 사용자 입력을 HTML·파일명에 쓰기 전에 다루는 작은 도우미 함수 모음입니다.

// 숫자를 1,234,567 형식으로 바꿉니다(값이 없으면 빈 문자열).
export function won(value: number | string | null | undefined): string {
  // 빈 값이면 빈 문자열을 돌려줍니다.
  if (value === null || value === undefined || value === '') return '';
  // 숫자로 바꿉니다.
  const n = Number(value);
  // 숫자가 아니면 원래 값을 그대로 문자열로 돌려줍니다.
  return Number.isFinite(n) ? n.toLocaleString('ko-KR') : String(value);
}

// ISO 날짜·시각 문자열을 '2026. 11. 29.' 같은 한국식 날짜로 바꿉니다.
export function koDate(value: string | null | undefined): string {
  // 값이 없으면 빈 문자열입니다.
  if (!value) return '';
  // 날짜 객체로 바꿉니다.
  const d = new Date(value);
  // 올바른 날짜면 한국식으로, 아니면 원래 값을 돌려줍니다.
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('ko-KR');
}

// ISO 시각 문자열을 날짜+시간 한국식 표기로 바꿉니다.
export function koDateTime(value: string | null | undefined): string {
  // 값이 없으면 빈 문자열입니다.
  if (!value) return '';
  // 한국 시간대로 표시합니다.
  return new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

// 오늘 날짜를 YYMMDD(예: 261129) 형식으로 만듭니다(엑셀 파일명용).
export function yymmdd(date = new Date()): string {
  // 연도 뒤 두 자리입니다.
  const yy = String(date.getFullYear()).slice(2);
  // 월을 두 자리로 맞춥니다.
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  // 일을 두 자리로 맞춥니다.
  const dd = String(date.getDate()).padStart(2, '0');
  // 이어 붙여 돌려줍니다.
  return yy + mm + dd;
}

// 이번 달을 'YYYY-MM' 형식으로 돌려줍니다(한국 시간 기준).
export function thisMonth(): string {
  // 한국 시간 기준 날짜 문자열(YYYY-MM-DD)을 만들고 앞 7자리만 씁니다.
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 7);
}

// 'YYYY-MM' 이 올바른 월 형식인지 확인하고, 아니면 이번 달을 돌려줍니다.
export function normalizeMonth(value: string | undefined): string {
  // 형식이 맞으면 그대로, 아니면 이번 달입니다.
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : thisMonth();
}

// 'YYYY-MM' 의 다음 달 1일을 'YYYY-MM-01' 로 돌려줍니다(기간 조회의 끝값).
export function nextMonthStart(month: string): string {
  // 연과 월을 숫자로 나눕니다.
  const [y, m] = month.split('-').map(Number);
  // 12월이면 다음 해 1월, 아니면 같은 해 다음 달입니다.
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
  // 두 자리 월로 맞춰 돌려줍니다.
  return `${ny}-${String(nm).padStart(2, '0')}-01`;
}

// 폼 값에서 숫자만 남겨 정수로 바꿉니다(빈 값이면 0).
export function toInt(value: FormDataEntryValue | null): number {
  // 문자열에서 숫자가 아닌 글자를 지웁니다.
  const digits = String(value ?? '').replace(/[^0-9]/g, '');
  // 숫자가 남았으면 정수로, 없으면 0입니다.
  return digits ? Number(digits) : 0;
}

// 폼 값을 앞뒤 공백을 지운 문자열로 바꾸고, 비었으면 null 을 돌려줍니다.
export function textOrNull(value: FormDataEntryValue | null): string | null {
  // 문자열로 바꾸고 공백을 지웁니다.
  const s = String(value ?? '').trim();
  // 비었으면 null 입니다.
  return s === '' ? null : s;
}

// 한국 시간 기준 오늘(+offsetDays 일)의 날짜를 'YYYY-MM-DD' 로 돌려줍니다.
export function kstDate(offsetDays = 0): string {
  // 지금 시각에 일수를 더합니다.
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  // 스웨덴 표기(YYYY-MM-DD)를 한국 시간대로 만듭니다.
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
}
