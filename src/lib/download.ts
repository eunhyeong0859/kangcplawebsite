// 브라우저에서 Blob 을 파일로 내려받게 합니다.
export function saveFile(fileName: string, blob: Blob): void {
  // Blob 을 가리키는 임시 주소를 만듭니다.
  const url = URL.createObjectURL(blob);
  // 보이지 않는 링크를 만듭니다.
  const a = document.createElement('a');
  // 링크 주소를 임시 주소로 지정합니다.
  a.href = url;
  // 저장될 파일 이름을 지정합니다.
  a.download = fileName;
  // 문서에 붙여야 일부 브라우저에서 클릭이 동작합니다.
  document.body.append(a);
  // 클릭해 다운로드를 시작합니다.
  a.click();
  // 링크를 제거합니다.
  a.remove();
  // 다운로드가 시작될 시간을 준 뒤 임시 주소를 해제합니다.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
