// 상태 값에 따라 색이 다른 작은 표시(알약 모양)를 그립니다.
export function StatusPill({ status }: { status: string }) {
  // 완료·재직은 초록, 대기·예정·접수는 노랑, 퇴사는 회색으로 정합니다.
  const tone = ['처리완료', '재직'].includes(status) ? 'done' : status === '퇴사' ? 'off' : 'warn';
  // 표시를 그립니다.
  return <span className={`pill ${tone}`}>{status}</span>;
}
