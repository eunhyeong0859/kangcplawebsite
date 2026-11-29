// 제목이 있는 흰색 상자(패널) 컴포넌트입니다.
export function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  // 패널을 그립니다.
  return (
    <section className="panel">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
