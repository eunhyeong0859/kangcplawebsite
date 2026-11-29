// 압축 없이(STORE 방식) 여러 파일을 하나의 zip 으로 묶는 최소 구현입니다. xlsx 파일은 zip 형식입니다.

// CRC32 체크섬 계산용 표를 한 번만 만들어 둡니다.
const CRC_TABLE = (() => {
  // 256칸짜리 부호 없는 32비트 배열입니다.
  const table = new Uint32Array(256);
  // 0~255 각 바이트 값에 대해 계산합니다.
  for (let n = 0; n < 256; n++) {
    // 현재 값입니다.
    let c = n;
    // 8비트를 하나씩 처리합니다.
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    // 결과를 표에 저장합니다.
    table[n] = c >>> 0;
  }
  // 완성된 표를 돌려줍니다.
  return table;
})();

// 바이트 배열의 CRC32 값을 계산합니다(zip 무결성 검사용).
export function crc32(bytes: Uint8Array): number {
  // 초기값입니다.
  let c = 0xffffffff;
  // 모든 바이트를 표를 이용해 누적합니다.
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  // 마지막에 비트를 뒤집어 돌려줍니다.
  return (c ^ 0xffffffff) >>> 0;
}

// [파일 경로, 내용] 목록을 받아 xlsx(zip) Blob 을 만듭니다.
export function zip(files: [string, Uint8Array][]): Blob {
  // 파일 이름을 UTF-8 바이트로 바꾸는 도구입니다.
  const enc = new TextEncoder();
  // 각 파일의 로컬 헤더+내용 조각입니다.
  const parts: Uint8Array[] = [];
  // 중앙 디렉터리(파일 목록) 조각입니다.
  const central: Uint8Array[] = [];
  // 지금까지 쓴 바이트 수(다음 파일의 시작 위치)입니다.
  let offset = 0;
  // 파일을 하나씩 처리합니다.
  for (const [name, data] of files) {
    // 파일 이름 바이트입니다.
    const nameBytes = enc.encode(name);
    // 내용의 체크섬입니다.
    const crc = crc32(data);
    // 30바이트 로컬 파일 헤더를 만듭니다.
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); // 로컬 헤더 서명
    h.setUint16(4, 20, true); // 필요한 zip 버전
    h.setUint16(6, 0x0800, true); // 파일 이름이 UTF-8 임을 표시
    h.setUint32(14, crc, true); // CRC32
    h.setUint32(18, data.length, true); // 압축된 크기(무압축이므로 원본과 같음)
    h.setUint32(22, data.length, true); // 원본 크기
    h.setUint16(26, nameBytes.length, true); // 파일 이름 길이
    // 헤더, 이름, 내용 순서로 붙입니다.
    parts.push(new Uint8Array(h.buffer), nameBytes, data);
    // 46바이트 중앙 디렉터리 항목을 만듭니다.
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); // 중앙 디렉터리 서명
    c.setUint16(4, 20, true); // 만든 zip 버전
    c.setUint16(6, 20, true); // 필요한 zip 버전
    c.setUint16(8, 0x0800, true); // UTF-8 이름 표시
    c.setUint32(16, crc, true); // CRC32
    c.setUint32(20, data.length, true); // 압축된 크기
    c.setUint32(24, data.length, true); // 원본 크기
    c.setUint16(28, nameBytes.length, true); // 파일 이름 길이
    c.setUint32(42, offset, true); // 로컬 헤더 시작 위치
    // 항목과 이름을 중앙 디렉터리에 붙입니다.
    central.push(new Uint8Array(c.buffer), nameBytes);
    // 다음 파일 시작 위치를 계산합니다.
    offset += 30 + nameBytes.length + data.length;
  }
  // 중앙 디렉터리 전체 크기입니다.
  const size = central.reduce((sum, b) => sum + b.length, 0);
  // 22바이트 끝 레코드를 만듭니다.
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // 끝 레코드 서명
  end.setUint16(8, files.length, true); // 이 디스크의 파일 수
  end.setUint16(10, files.length, true); // 전체 파일 수
  end.setUint32(12, size, true); // 중앙 디렉터리 크기
  end.setUint32(16, offset, true); // 중앙 디렉터리 시작 위치
  // 모든 조각을 이어 xlsx MIME 타입의 Blob 으로 돌려줍니다.
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)].map((b) => b.slice().buffer as ArrayBuffer), {
    // 엑셀 파일 형식입니다.
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
