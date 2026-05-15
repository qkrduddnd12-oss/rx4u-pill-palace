export type PillItem = {
  name: string;
  shape: "원형" | "타원형" | "장방형" | "캡슐";
  color: "흰색" | "노란색" | "분홍색" | "파란색" | "주황색";
  size: "소" | "중" | "대";
  type: "정제" | "캡슐" | "당의정" | "필름코팅";
  imprint: string;
  use: string;
};

export const PILL_DB: PillItem[] = [
  { name: "타이레놀 500mg", shape: "장방형", color: "흰색", size: "중", type: "필름코팅", imprint: "TYLENOL 500", use: "해열·진통" },
  { name: "애드빌 200mg", shape: "타원형", color: "주황색", size: "소", type: "당의정", imprint: "ADVIL", use: "소염·진통" },
  { name: "아스피린 100mg", shape: "원형", color: "흰색", size: "소", type: "정제", imprint: "BAYER", use: "혈전 예방" },
  { name: "오메프라졸 20mg", shape: "캡슐", color: "분홍색", size: "중", type: "캡슐", imprint: "OME 20", use: "위산 분비 억제" },
  { name: "세트리진 10mg", shape: "타원형", color: "흰색", size: "소", type: "필름코팅", imprint: "C 10", use: "알레르기" },
  { name: "메트포르민 500mg", shape: "원형", color: "흰색", size: "중", type: "필름코팅", imprint: "M 500", use: "당뇨 관리" },
  { name: "암로디핀 5mg", shape: "원형", color: "노란색", size: "소", type: "정제", imprint: "AML 5", use: "고혈압" },
  { name: "비타민D 1000IU", shape: "캡슐", color: "노란색", size: "소", type: "캡슐", imprint: "VD", use: "영양 보충" },
  { name: "아목시실린 500mg", shape: "캡슐", color: "파란색", size: "대", type: "캡슐", imprint: "AMOX 500", use: "항생제" },
  { name: "로라타딘 10mg", shape: "원형", color: "분홍색", size: "소", type: "당의정", imprint: "L 10", use: "알레르기" },
  { name: "로수바스타틴 10mg", shape: "원형", color: "분홍색", size: "소", type: "필름코팅", imprint: "RSV 10", use: "콜레스테롤" },
  { name: "이부프로펜 400mg", shape: "장방형", color: "주황색", size: "중", type: "필름코팅", imprint: "IBU 400", use: "소염·진통" },
];

export const COLOR_SWATCH: Record<string, string> = {
  "흰색": "oklch(0.98 0 0)",
  "노란색": "var(--peach)",
  "분홍색": "oklch(0.88 0.07 10)",
  "파란색": "var(--sky)",
  "주황색": "oklch(0.85 0.1 50)",
};

export const FAVORITES_KEY = "rx4u_favorites";
export const CONSENT_KEY = "rx4u_favorites_consent";

export function getFavorites(): string[] {
  try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]"); }
  catch { return []; }
}

export function saveFavorites(names: string[]) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(names));
}
