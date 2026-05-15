import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Pill, Upload, Sparkles, ShieldCheck, ScanSearch, Loader2, X, Filter, Search, Camera, Sun, Contrast, Maximize2, Crosshair, Info, FlaskConical, Activity, ShieldAlert, Trophy, AlertTriangle, CheckCircle2, XCircle, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { PILL_DB, COLOR_SWATCH, getFavorites, saveFavorites, CONSENT_KEY } from "@/lib/pill-data";

type PillAnalysisResult = {
  name: string;
  category: string;
  appearance: { color: string; shape: string; imprint: string; size: string };
  ingredients: { korean: string[]; english: string[] };
  effects: string[];
  durInfo: { level: string; warnings: string[]; interactions: string[]; contraindications: string[] };
  dopingInfo: { prohibited: boolean; substance: string; details: string };
  precautions: string[];
};

const SHAPES = ["원형", "타원형", "장방형", "캡슐"] as const;
const COLORS = ["흰색", "노란색", "분홍색", "파란색", "주황색"] as const;
const SIZES = ["소", "중", "대"] as const;
const TYPES = ["정제", "캡슐", "당의정", "필름코팅"] as const;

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
  const [result, setResult] = useState<PillAnalysisResult | null>({
    name: "타이레놀 500mg (Acetaminophen)",
    category: "해열진통제",
    appearance: { color: "흰색", shape: "장방형", imprint: "TYLENOL 500", size: "중" },
    ingredients: {
      korean: ["아세트아미노펜 500mg", "옥수수전분", "히드록시프로필셀룰로오스"],
      english: ["Acetaminophen 500mg", "Corn Starch", "Hydroxypropyl Cellulose"],
    },
    effects: ["해열 (발열 증상 완화)", "진통 (두통, 치통, 근육통, 생리통 완화)", "감기로 인한 통증 및 발열 완화"],
    durInfo: {
      level: "주의",
      warnings: ["간질환 환자 복용 주의", "알코올 섭취 시 간독성 위험 증가"],
      interactions: ["와파린(혈액희석제)", "이소니아지드(결핵약)"],
      contraindications: ["중증 간질환 환자", "아세트아미노펜 과민 반응자"],
    },
    dopingInfo: {
      prohibited: false,
      substance: "해당 없음",
      details: "아세트아미노펜(파라세타몰)은 세계반도핑기구(WADA) 금지약물 목록에 포함되지 않아 운동선수가 자유롭게 사용할 수 있습니다.",
    },
    precautions: [
      "1일 최대 4,000mg을 초과하여 복용하지 마세요",
      "음주 중이거나 습관적으로 음주하는 경우 복용 전 의사와 상담하세요",
      "다른 해열진통제와 함께 복용하지 마세요",
      "임산부·수유부는 복용 전 전문가와 상담하세요",
    ],
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const [favorites, setFavorites] = useState<string[]>(getFavorites);

  const toggleFavorite = (name: string) => {
    const isFirst = !localStorage.getItem(CONSENT_KEY);
    if (isFirst) {
      localStorage.setItem(CONSENT_KEY, "1");
      toast.info("즐겨찾기는 이 기기의 브라우저 로컬스토리지에 저장됩니다.", {
        duration: Infinity,
        closeButton: true,
      });
    }
    setFavorites((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      saveFavorites(next);
      return next;
    });
  };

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
      const data = (await res.json()) as { result: PillAnalysisResult };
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
        <Link
          to="/favorites"
          className="flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-sm font-medium shadow-card transition hover:scale-105"
        >
          <Heart className={`h-4 w-4 ${favorites.length > 0 ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
          <span>즐겨찾기</span>
          {favorites.length > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {favorites.length}
            </span>
          )}
        </Link>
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
              <div key={p.name} className="group relative rounded-3xl bg-gradient-to-br from-card to-muted/40 p-5 shadow-card transition hover:-translate-y-1">
                <button
                  onClick={() => toggleFavorite(p.name)}
                  className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-card/80 shadow-card backdrop-blur transition hover:scale-110"
                  aria-label="즐겨찾기"
                >
                  <Heart className={`h-4 w-4 transition ${favorites.includes(p.name) ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
                </button>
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
            {/* 왼쪽: 촬영 주의사항 패널 */}
            <div className="rounded-3xl bg-muted/40 p-6">
              <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                <Camera className="h-5 w-5 text-primary" /> 촬영 주의사항
              </h3>
              <p className="mb-5 text-sm text-muted-foreground">정확한 인식을 위해 아래 사항을 지켜 주세요</p>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-card p-4 shadow-card">
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <LightingIllustration />
                  </div>
                  <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                    <Sun className="h-3.5 w-3.5 text-yellow-500" /> 빛 (조명)
                  </p>
                  <p className="text-xs text-muted-foreground">밝고 균일한 자연광·실내조명 사용, 역광·그림자 금지</p>
                </div>

                <div className="rounded-2xl bg-card p-4 shadow-card">
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <ContrastIllustration />
                  </div>
                  <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                    <Contrast className="h-3.5 w-3.5 text-blue-500" /> 대비 (배경)
                  </p>
                  <p className="text-xs text-muted-foreground">흰색·단색 배경으로 알약 색상과 각인을 뚜렷하게</p>
                </div>

                <div className="rounded-2xl bg-card p-4 shadow-card">
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <PositionIllustration />
                  </div>
                  <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                    <Crosshair className="h-3.5 w-3.5 text-green-500" /> 위치 (구도)
                  </p>
                  <p className="text-xs text-muted-foreground">화면 중앙에 수평으로 놓고, 기울어지지 않게 촬영</p>
                </div>

                <div className="rounded-2xl bg-card p-4 shadow-card">
                  <div className="mb-3 overflow-hidden rounded-xl">
                    <SizeIllustration />
                  </div>
                  <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                    <Maximize2 className="h-3.5 w-3.5 text-purple-500" /> 사이즈 (거리)
                  </p>
                  <p className="text-xs text-muted-foreground">알약이 화면의 50% 이상 차지하도록 가까이 촬영</p>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-2xl bg-accent/60 p-4 text-xs text-accent-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <p>본 결과는 참고용이며, 실제 복용 전에는 반드시 약사 또는 의사와 상담하세요.</p>
              </div>
            </div>

            {/* 오른쪽: 이미지 업로드 + 분석결과 */}
            <div className="flex flex-col gap-4">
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
                className="w-full rounded-full shadow-soft"
              >
                {loading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> 분석 중...</>
                ) : (
                  <><ScanSearch className="mr-2 h-4 w-4" /> 알약 분석하기</>
                )}
              </Button>

            </div>
          </div>

          {/* 분석 결과 탭 */}
          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">분석 결과</h3>
              </div>
              {result && (
                <button
                  onClick={() => toggleFavorite(result.name)}
                  className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm shadow-card transition hover:scale-105"
                  aria-label="즐겨찾기"
                >
                  <Heart className={`h-4 w-4 transition ${favorites.includes(result.name) ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
                  <span className="text-xs text-muted-foreground">{favorites.includes(result.name) ? "즐겨찾기 해제" : "즐겨찾기"}</span>
                </button>
              )}
            </div>

            {!result && !loading && (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border bg-muted/30 py-14 text-center text-muted-foreground">
                <ScanSearch className="h-10 w-10 opacity-30" />
                <p className="text-sm">알약 이미지를 업로드하고 분석하기 버튼을 눌러 주세요</p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-muted/30 py-14">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">AI가 알약을 분석하는 중이에요...</p>
              </div>
            )}

            {result && (
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="mb-4 flex h-auto w-full flex-wrap gap-1 rounded-2xl bg-muted/60 p-1.5">
                  <TabsTrigger value="basic" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <Info className="h-3.5 w-3.5" /> 기본정보
                  </TabsTrigger>
                  <TabsTrigger value="ingredients" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <FlaskConical className="h-3.5 w-3.5" /> 성분
                  </TabsTrigger>
                  <TabsTrigger value="effects" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <Activity className="h-3.5 w-3.5" /> 효과
                  </TabsTrigger>
                  <TabsTrigger value="dur" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <ShieldAlert className="h-3.5 w-3.5" /> DUR 안전성
                  </TabsTrigger>
                  <TabsTrigger value="doping" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <Trophy className="h-3.5 w-3.5" /> 도핑금지
                  </TabsTrigger>
                  <TabsTrigger value="precautions" className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium">
                    <AlertTriangle className="h-3.5 w-3.5" /> 주의사항
                  </TabsTrigger>
                </TabsList>

                {/* 기본정보 */}
                <TabsContent value="basic">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl bg-muted/40 p-5">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">약물명</p>
                      <p className="text-xl font-bold">{result.name}</p>
                    </div>
                    <div className="rounded-2xl bg-muted/40 p-5">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">카테고리</p>
                      <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">{result.category}</span>
                    </div>
                    <div className="rounded-2xl bg-muted/40 p-5 sm:col-span-2">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">외형 정보</p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                          { label: "색상", value: result.appearance.color },
                          { label: "모양", value: result.appearance.shape },
                          { label: "각인", value: result.appearance.imprint },
                          { label: "크기", value: result.appearance.size },
                        ].map((item) => (
                          <div key={item.label} className="rounded-xl bg-card p-3 text-center shadow-card">
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                            <p className="mt-1 font-semibold">{item.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* 성분 */}
                <TabsContent value="ingredients">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl bg-muted/40 p-5">
                      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <FlaskConical className="h-3.5 w-3.5" /> 성분명 (한글)
                      </p>
                      <ul className="space-y-2">
                        {result.ingredients.korean.map((ing, i) => (
                          <li key={i} className="flex items-center gap-2 rounded-xl bg-card px-4 py-2.5 shadow-card">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            <span className="text-sm font-medium">{ing}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-muted/40 p-5">
                      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <FlaskConical className="h-3.5 w-3.5" /> Ingredients (English)
                      </p>
                      <ul className="space-y-2">
                        {result.ingredients.english.map((ing, i) => (
                          <li key={i} className="flex items-center gap-2 rounded-xl bg-card px-4 py-2.5 shadow-card">
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                            <span className="font-mono text-sm">{ing}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </TabsContent>

                {/* 효과 */}
                <TabsContent value="effects">
                  <div className="rounded-2xl bg-muted/40 p-5">
                    <p className="mb-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Activity className="h-3.5 w-3.5" /> 효능·효과
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {result.effects.map((effect, i) => (
                        <div key={i} className="flex items-start gap-3 rounded-xl bg-card p-4 shadow-card">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                          <p className="text-sm">{effect}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* DUR 안전성 */}
                <TabsContent value="dur">
                  <div className="grid gap-4">
                    <div className="flex items-center gap-3 rounded-2xl bg-muted/40 p-5">
                      <ShieldAlert className="h-6 w-6 text-blue-500" />
                      <div>
                        <p className="text-xs text-muted-foreground">DUR 점검 등급</p>
                        <p className="font-bold">{result.durInfo.level}</p>
                      </div>
                    </div>
                    {[
                      { label: "경고 사항", items: result.durInfo.warnings, color: "text-red-500" },
                      { label: "병용주의 약물", items: result.durInfo.interactions, color: "text-orange-500" },
                      { label: "금기 대상", items: result.durInfo.contraindications, color: "text-yellow-600" },
                    ].map(({ label, items, color }) => items.length > 0 && (
                      <div key={label} className="rounded-2xl bg-muted/40 p-5">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
                        <ul className="space-y-2">
                          {items.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 rounded-xl bg-card px-4 py-2.5 shadow-card">
                              <AlertTriangle className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${color}`} />
                              <span className="text-sm">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                {/* 도핑금지 */}
                <TabsContent value="doping">
                  <div className="grid gap-4">
                    <div className={`flex items-center gap-4 rounded-2xl p-5 ${result.dopingInfo.prohibited ? "border border-red-200 bg-red-50" : "border border-green-200 bg-green-50"}`}>
                      {result.dopingInfo.prohibited ? (
                        <XCircle className="h-10 w-10 shrink-0 text-red-500" />
                      ) : (
                        <CheckCircle2 className="h-10 w-10 shrink-0 text-green-500" />
                      )}
                      <div>
                        <p className={`text-lg font-bold ${result.dopingInfo.prohibited ? "text-red-700" : "text-green-700"}`}>
                          {result.dopingInfo.prohibited ? "도핑금지 약물 포함" : "도핑금지 약물 해당 없음"}
                        </p>
                        <p className="text-sm text-muted-foreground">금지 성분: {result.dopingInfo.substance}</p>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-muted/40 p-5">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">상세 정보</p>
                      <p className="text-sm leading-relaxed">{result.dopingInfo.details}</p>
                    </div>
                  </div>
                </TabsContent>

                {/* 주의사항 */}
                <TabsContent value="precautions">
                  <div className="rounded-2xl bg-muted/40 p-5">
                    <p className="mb-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <AlertTriangle className="h-3.5 w-3.5" /> 복용 주의사항
                    </p>
                    <ul className="space-y-3">
                      {result.precautions.map((p, i) => (
                        <li key={i} className="flex items-start gap-3 rounded-xl bg-card px-4 py-3 shadow-card">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
                          <span className="text-sm">{p}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-start gap-2 rounded-2xl bg-accent/60 p-4 text-xs text-accent-foreground">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                      <p>본 결과는 참고용이며, 실제 복용 전에는 반드시 약사 또는 의사와 상담하세요.</p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            )}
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

function LightingIllustration() {
  return (
    <svg viewBox="0 0 160 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <rect width="160" height="110" rx="10" fill="#FFFBEB" />
      {/* surface */}
      <rect x="10" y="78" width="140" height="3" rx="1.5" fill="#D4B896" />
      {/* sun */}
      <circle cx="80" cy="16" r="10" fill="#FBBF24" />
      <line x1="80" y1="28" x2="80" y2="35" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="93" y1="24" x2="98" y2="29" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="67" y1="24" x2="62" y2="29" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="98" y1="16" x2="105" y2="16" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="62" y1="16" x2="55" y2="16" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="93" y1="8" x2="98" y2="3" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <line x1="67" y1="8" x2="62" y2="3" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      {/* light rays */}
      <line x1="55" y1="30" x2="35" y2="76" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="4,3" />
      <line x1="80" y1="28" x2="80" y2="76" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="4,3" />
      <line x1="105" y1="30" x2="125" y2="76" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="4,3" />
      {/* pill */}
      <ellipse cx="80" cy="72" rx="34" ry="14" fill="white" stroke="#D1D5DB" strokeWidth="1.5" />
      <ellipse cx="80" cy="72" rx="34" ry="14" fill="url(#lightGrad)" />
      <line x1="80" y1="59" x2="80" y2="85" stroke="#E5E7EB" strokeWidth="1" />
      <text x="63" y="75" fontSize="7.5" fill="#9CA3AF" fontFamily="monospace">RX · 4U</text>
      <defs>
        <linearGradient id="lightGrad" x1="46" y1="60" x2="114" y2="84" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F9FAFB" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      {/* badge */}
      <circle cx="138" cy="20" r="11" fill="#22C55E" />
      <path d="M133 20 L137 24 L143 15" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ContrastIllustration() {
  return (
    <svg viewBox="0 0 160 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <rect width="160" height="110" rx="10" fill="#EFF6FF" />
      {/* white sheet background */}
      <rect x="18" y="15" width="124" height="82" rx="8" fill="white" stroke="#E5E7EB" strokeWidth="1" />
      {/* shadow */}
      <rect x="22" y="19" width="124" height="82" rx="8" fill="#F3F4F6" opacity="0.5" />
      <rect x="18" y="15" width="124" height="82" rx="8" fill="white" />
      {/* pill on white background */}
      <ellipse cx="80" cy="58" rx="36" ry="17" fill="#FB923C" />
      <ellipse cx="80" cy="58" rx="36" ry="17" fill="url(#contrastGrad)" />
      <ellipse cx="65" cy="50" rx="12" ry="6" fill="white" fillOpacity="0.35" />
      <line x1="80" y1="42" x2="80" y2="74" stroke="#EA580C" strokeWidth="1.2" strokeOpacity="0.6" />
      <text x="62" y="61" fontSize="7.5" fill="#7C2D12" fontFamily="monospace" fontWeight="600">RX · 4U</text>
      {/* label */}
      <text x="80" y="107" fontSize="8" fill="#6B7280" textAnchor="middle" fontFamily="sans-serif">흰색 단색 배경</text>
      <defs>
        <linearGradient id="contrastGrad" x1="44" y1="44" x2="116" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDBA74" />
          <stop offset="1" stopColor="#F97316" />
        </linearGradient>
      </defs>
      {/* badge */}
      <circle cx="138" cy="25" r="11" fill="#3B82F6" />
      <path d="M133 25 L137 29 L143 20" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PositionIllustration() {
  return (
    <svg viewBox="0 0 160 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <rect width="160" height="110" rx="10" fill="#F0FDF4" />
      {/* camera frame */}
      <rect x="12" y="8" width="136" height="94" rx="10" fill="white" stroke="#D1D5DB" strokeWidth="1.5" />
      {/* corner brackets */}
      <path d="M22 18 L22 31 M22 18 L35 18" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M138 18 L138 31 M138 18 L125 18" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M22 92 L22 79 M22 92 L35 92" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M138 92 L138 79 M138 92 L125 92" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
      {/* crosshair guide lines */}
      <line x1="80" y1="16" x2="80" y2="84" stroke="#22C55E" strokeWidth="0.8" strokeDasharray="5,4" strokeOpacity="0.45" />
      <line x1="20" y1="55" x2="140" y2="55" stroke="#22C55E" strokeWidth="0.8" strokeDasharray="5,4" strokeOpacity="0.45" />
      <circle cx="80" cy="55" r="3" fill="#22C55E" fillOpacity="0.5" />
      {/* pill centered */}
      <ellipse cx="80" cy="55" rx="30" ry="13" fill="white" stroke="#A78BFA" strokeWidth="1.5" />
      <ellipse cx="80" cy="55" rx="30" ry="13" fill="url(#posGrad)" />
      <ellipse cx="67" cy="49" rx="9" ry="4.5" fill="white" fillOpacity="0.4" />
      <line x1="80" y1="43" x2="80" y2="67" stroke="#7C3AED" strokeWidth="1" strokeOpacity="0.4" />
      <defs>
        <linearGradient id="posGrad" x1="50" y1="44" x2="110" y2="68" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EDE9FE" />
          <stop offset="1" stopColor="#C4B5FD" />
        </linearGradient>
      </defs>
      {/* badge */}
      <circle cx="138" cy="20" r="11" fill="#22C55E" />
      <path d="M133 20 L137 24 L143 15" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SizeIllustration() {
  return (
    <svg viewBox="0 0 160 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <rect width="160" height="110" rx="10" fill="#FAF5FF" />
      {/* camera frame */}
      <rect x="12" y="6" width="136" height="96" rx="10" fill="white" stroke="#D1D5DB" strokeWidth="1.5" />
      {/* corner brackets */}
      <path d="M22 16 L22 29 M22 16 L35 16" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M138 16 L138 29 M138 16 L125 16" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M22 96 L22 83 M22 96 L35 96" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M138 96 L138 83 M138 96 L125 96" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
      {/* large pill filling most of frame */}
      <ellipse cx="80" cy="54" rx="52" ry="24" fill="url(#sizeGrad)" stroke="#A855F7" strokeWidth="1.5" />
      <ellipse cx="62" cy="43" rx="16" ry="8" fill="white" fillOpacity="0.35" />
      <line x1="80" y1="31" x2="80" y2="77" stroke="#7E22CE" strokeWidth="1.2" strokeOpacity="0.4" />
      <text x="60" y="57" fontSize="8.5" fill="#6B21A8" fontFamily="monospace" fontWeight="700">RX · 4U</text>
      {/* width arrows */}
      <path d="M18 54 L26 54" stroke="#A855F7" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M18 54 L23 50 M18 54 L23 58" stroke="#A855F7" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M142 54 L134 54" stroke="#A855F7" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M142 54 L137 50 M142 54 L137 58" stroke="#A855F7" strokeWidth="1.5" strokeLinecap="round" />
      {/* label */}
      <text x="80" y="106" fontSize="8" fill="#7C3AED" textAnchor="middle" fontFamily="sans-serif">화면의 50% 이상</text>
      <defs>
        <linearGradient id="sizeGrad" x1="28" y1="34" x2="132" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E9D5FF" />
          <stop offset="1" stopColor="#C084FC" />
        </linearGradient>
      </defs>
      {/* badge */}
      <circle cx="138" cy="18" r="11" fill="#A855F7" />
      <path d="M133 18 L137 22 L143 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
