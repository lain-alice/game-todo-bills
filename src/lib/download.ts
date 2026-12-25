export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** 엑셀이 수식으로 실행하지 않도록 =, +, -, @로 시작하는 글자 앞에 '를 붙인다. */
function csvCell(value: string | number): string {
  const s = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${s.replaceAll('"', '""')}"`;
}

export function toCsv(rows: (string | number)[][]): string {
  return "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"); // \ufeff: 엑셀에서 한글이 깨지지 않게
}
