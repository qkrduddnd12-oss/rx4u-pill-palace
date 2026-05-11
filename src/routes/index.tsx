import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Pill, Upload, Sparkles, ShieldCheck, ScanSearch, Loader2, X, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

type PillItem = {
  name: string;
  shape: "원형" | "타원형" | "장방형" | "캡슐";
  color: "흰색" | "노란색" | "분홍색" | "파란색" | "주황색";
  size: "소" | "중" | "대";
  type: "정제" | "캡슐" | "당의정" | "필름코팅";
  imprint: string;
  use: string;
};

const PILL_DB: PillItem[] = [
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

const SHAPES = ["원형", "타원형", "장방형", "캡슐"] as const;
const COLORS = ["흰색", "노란색", "분홍색", "파란색", "주황색"] as const;
const SIZES = ["소", "중", "대"] as const;
const TYPES = ["정제", "캡슐", "당의정", "필름코팅"] as const;

const COLOR_SWATCH: Record<string, string> = {
  "흰색": "oklch(0.98 0 0)",
  "노란색": "var(--peach)",
  "분홍색": "oklch(0.88 0.07 10)",
  "파란색": "var(--sky)",
  "주황색": "oklch(0.85 0.1 50)",
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RX4U — 알약 이미지 인식 서비스" },
      {
        name: "description",
        content:
          "RX4U는 알약 사진 한 장으로 약물 정보를 빠르게 알려주는 AI 알약 인식 서비스입니다.",
      },
      { property: "og:title", content: "RX4U — 알약 이미지 인식" },
      { property: "og:description", content: "사진으로 알약을 식별하세요. 빠르고 안전하게." },
    ],
  }),
  component: Home,
});

function Home() {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [shape, setShape] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [pillType, setPillType] = useState<string | null>(null);

  const filtered = PILL_DB.filter((p) => {
    if (shape && p.shape !== shape) return false;
    if (color && p.color !== color) return false;
    if (size && p.size !== size) return false;
    if (pillType && p.type !== pillType) return false;
    if (query && !(`${p.name} ${p.imprint} ${p.use}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  });

  const resetFilters = () => {
    setQuery(""); setShape(null); setColor(null); setSize(null); setPillType(null);
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("이미지 파일을 업로드해 주세요");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const onAnalyze = async () => {
    if (!preview) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: preview }),
      });
      if (!res.ok) {
        const msg = await res.text();
        if (res.status === 429) toast.error("요청이 많습니다. 잠시 후 다시 시도해 주세요.");
        else if (res.status === 402) toast.error("크레딧이 소진되었습니다. 워크스페이스에 크레딧을 추가해 주세요.");
        else toast.error(msg || "분석에 실패했습니다");
        return;
      }
      const data = (await res.json()) as { result: string };
      setResult(data.result);
    } catch {
      toast.error("네트워크 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-soft shadow-soft">
            <Pill className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight">RX4U</span>
        </div>
        <nav className="hidden gap-8 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">기능</a>
          <a href="#how" className="hover:text-foreground">이용방법</a>
          <a href="#filter" className="hover:text-foreground">조건 검색</a>
          <a href="#scan" className="hover:text-foreground">알약 검색</a>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24">
        {/* Hero */}
        <section className="grid gap-10 py-12 md:grid-cols-2 md:py-20">
          <div className="flex flex-col justify-center">
            <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground shadow-card">
              <Sparkles className="h-4 w-4" /> AI 기반 알약 식별
            </span>
            <h1 className="text-5xl font-bold leading-tight md:text-6xl">
              사진 한 장으로
              <br />
              <span className="bg-gradient-to-r from-primary via-[oklch(0.78_0.1_300)] to-[oklch(0.78_0.1_200)] bg-clip-text text-transparent">
                알약을 알아내세요
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              RX4U는 알약의 색상, 모양, 각인을 분석해 약물 정보를 친절하게 알려드립니다.
              안전한 복약을 위한 첫 걸음이에요.
            </p>
            <div className="mt-8 flex gap-3">
              <Button
                size="lg"
                className="rounded-full px-7 shadow-soft"
                onClick={() => document.getElementById("scan")?.scrollIntoView({ behavior: "smooth" })}
              >
                지금 검색하기
              </Button>
              <Button size="lg" variant="outline" className="rounded-full px-7">
                서비스 소개
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-[3rem] bg-gradient-hero blur-2xl opacity-70" />
            <div className="glass rounded-[2.5rem] p-8 shadow-soft">
              <div className="grid grid-cols-3 gap-4">
                {[
                  { c: "var(--peach)", label: "캡슐" },
                  { c: "var(--lavender)", label: "정제" },
                  { c: "var(--mint)", label: "당의정" },
                  { c: "var(--sky)", label: "장용정" },
                  { c: "var(--peach)", label: "서방정" },
                  { c: "var(--lavender)", label: "필름코팅" },
                ].map((p, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-3xl shadow-card transition hover:-translate-y-1"
                    style={{
                      background: `linear-gradient(135deg, ${p.c}, white)`,
                    }}
                    title={p.label}
                  />
                ))}
              </div>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                다양한 형태의 알약을 인식할 수 있어요
              </p>
            </div>
          </div>
        </section>

        {/* Filter Section */}
        <section id="filter" className="mt-10 rounded-[2.5rem] bg-card p-8 shadow-card md:p-12">
          <div className="mb-8 flex flex-col gap-2 text-center">
            <div className="mx-auto flex items-center gap-2 text-primary">
              <Filter className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">조건으로 찾기</span>
            </div>
            <h2 className="text-3xl font-bold md:text-4xl">모양·색상·크기로 알약 검색</h2>
            <p className="text-muted-foreground">사진이 없어도 외형 정보만으로 알약을 찾아볼 수 있어요</p>
          </div>

          <div className="mb-6 flex items-center gap-3 rounded-2xl bg-muted/40 p-3">
            <Search className="ml-2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="약 이름, 각인, 효능으로 검색"
              className="border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            <FilterGroup label="모양" options={SHAPES as readonly string[]} value={shape} onChange={setShape} />
            <FilterGroup label="색상" options={COLORS as readonly string[]} value={color} onChange={setColor} swatches={COLOR_SWATCH} />
            <FilterGroup label="크기" options={SIZES as readonly string[]} value={size} onChange={setSize} />
            <FilterGroup label="종류" options={TYPES as readonly string[]} value={pillType} onChange={setPillType} />
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              총 <span className="font-semibold text-foreground">{filtered.length}</span>개의 결과
            </p>
            <Button variant="ghost" size="sm" onClick={resetFilters} className="rounded-full">
              <X className="mr-1 h-3.5 w-3.5" /> 필터 초기화
            </Button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.length === 0 && (
              <div className="col-span-full rounded-3xl bg-muted/40 p-10 text-center text-muted-foreground">
                조건에 맞는 알약을 찾지 못했어요. 필터를 조정해 보세요.
              </div>
            )}
            {filtered.map((p) => (
              <div key={p.name} className="group rounded-3xl bg-gradient-to-br from-card to-muted/40 p-5 shadow-card transition hover:-translate-y-1">
                <div className="mb-4 flex items-center gap-3">
                  <div
                    className="h-12 w-12 rounded-2xl shadow-soft"
                    style={{
                      background: `linear-gradient(135deg, ${COLOR_SWATCH[p.color]}, white)`,
                    }}
                  />
                  <div>
                    <h3 className="font-bold leading-tight">{p.name}</h3>
                    <p className="text-xs text-muted-foreground">각인: {p.imprint}</p>
                  </div>
                </div>
                <p className="mb-3 text-sm text-foreground/80">{p.use}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[p.shape, p.color, p.size, p.type].map((t) => (
                    <span key={t} className="rounded-full bg-accent/60 px-2.5 py-0.5 text-xs text-accent-foreground">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Scan Section */}
        <section id="scan" className="mt-10 rounded-[2.5rem] bg-card p-8 shadow-card md:p-12">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">알약 이미지 업로드</h2>
            <p className="mt-2 text-muted-foreground">
              알약 사진을 올리면 AI가 즉시 분석해 드려요
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {!preview ? (
                <button
                  onClick={() => inputRef.current?.click()}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border bg-muted/40 transition hover:border-primary hover:bg-muted"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-soft shadow-soft">
                    <Upload className="h-7 w-7 text-primary-foreground" />
                  </div>
                  <p className="font-medium">클릭하여 이미지 선택</p>
                  <p className="text-sm text-muted-foreground">PNG · JPG · WEBP</p>
                </button>
              ) : (
                <div className="relative aspect-square overflow-hidden rounded-3xl shadow-card">
                  <img src={preview} alt="알약 미리보기" className="h-full w-full object-cover" />
                  <button
                    onClick={() => {
                      setPreview(null);
                      setResult(null);
                      if (inputRef.current) inputRef.current.value = "";
                    }}
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 shadow-card backdrop-blur transition hover:bg-card"
                    aria-label="이미지 제거"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <Button
                onClick={onAnalyze}
                disabled={!preview || loading}
                size="lg"
                className="mt-4 w-full rounded-full shadow-soft"
              >
                {loading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> 분석 중...</>
                ) : (
                  <><ScanSearch className="mr-2 h-4 w-4" /> 알약 분석하기</>
                )}
              </Button>
            </div>

            <div className="rounded-3xl bg-muted/40 p-6">
              <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Sparkles className="h-5 w-5 text-primary" /> 분석 결과
              </h3>
              {!result && !loading && (
                <p className="text-sm text-muted-foreground">
                  이미지를 업로드하고 "알약 분석하기" 버튼을 눌러 주세요.
                </p>
              )}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> AI가 알약을 살펴보는 중이에요...
                </div>
              )}
              {result && (
                <div className="prose prose-sm max-w-none whitespace-pre-wrap text-foreground">
                  {result}
                </div>
              )}
              <div className="mt-6 flex items-start gap-2 rounded-2xl bg-accent/60 p-4 text-xs text-accent-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  본 결과는 참고용이며, 실제 복용 전에는 반드시 약사 또는 의사와 상담하세요.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mt-20 grid gap-6 md:grid-cols-3">
          {[
            { icon: ScanSearch, title: "정확한 인식", desc: "색상·모양·각인까지 종합 분석합니다." },
            { icon: Sparkles, title: "친절한 설명", desc: "용도와 주의사항을 쉽게 안내해요." },
            { icon: ShieldCheck, title: "안전 우선", desc: "전문가 상담을 항상 함께 권장합니다." },
          ].map((f, i) => (
            <div key={i} className="rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-1">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-soft shadow-soft">
                <f.icon className="h-5 w-5 text-primary-foreground" />
              </div>
              <h3 className="mb-1 text-lg font-bold">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </section>

        {/* How */}
        <section id="how" className="mt-20">
          <h2 className="mb-8 text-center text-3xl font-bold">이용 방법</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { n: "01", t: "사진 촬영", d: "알약을 밝은 곳에서 또렷하게 촬영하세요." },
              { n: "02", t: "이미지 업로드", d: "RX4U에 사진을 업로드합니다." },
              { n: "03", t: "결과 확인", d: "AI가 분석한 알약 정보를 확인하세요." },
            ].map((s) => (
              <div key={s.n} className="relative overflow-hidden rounded-3xl bg-gradient-hero p-6 shadow-card">
                <div className="text-5xl font-black text-white/70">{s.n}</div>
                <h3 className="mt-3 text-lg font-bold">{s.t}</h3>
                <p className="mt-1 text-sm text-foreground/70">{s.d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        © 2026 RX4U · 알약 이미지 인식 서비스
      </footer>
    </div>
  );
}

function FilterGroup({
  label,
  options,
  value,
  onChange,
  swatches,
}: {
  label: string;
  options: readonly string[];
  value: string | null;
  onChange: (v: string | null) => void;
  swatches?: Record<string, string>;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-foreground/80">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(active ? null : opt)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "bg-muted/60 text-foreground/70 hover:bg-muted"
              }`}
            >
              {swatches && (
                <span
                  className="h-3 w-3 rounded-full border border-border/50"
                  style={{ background: swatches[opt] }}
                />
              )}
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
