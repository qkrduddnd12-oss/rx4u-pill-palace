import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Pill, Heart, ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PILL_DB, COLOR_SWATCH, getFavorites, saveFavorites, CONSENT_KEY } from "@/lib/pill-data";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [{ title: "즐겨찾기 — RX4U" }],
  }),
  component: Favorites,
});

function Favorites() {
  const [favorites, setFavorites] = useState<string[]>(getFavorites);

  const notifyConsentOnce = () => {
    const isFirst = !localStorage.getItem(CONSENT_KEY);
    if (isFirst) {
      localStorage.setItem(CONSENT_KEY, "1");
      toast.info("즐겨찾기는 이 기기의 브라우저 로컬스토리지에 저장됩니다.", {
        duration: Infinity,
        closeButton: true,
      });
    }
  };

  const toggleFavorite = (name: string) => {
    notifyConsentOnce();
    setFavorites((prev) => {
      const next = prev.filter((n) => n !== name);
      saveFavorites(next);
      return next;
    });
  };

  const clearAll = () => {
    saveFavorites([]);
    setFavorites([]);
  };

  const favoritedPills = PILL_DB.filter((p) => favorites.includes(p.name));

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-card transition hover:scale-105"
            aria-label="홈으로"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-soft shadow-soft">
              <Pill className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">RX4U</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 fill-red-500 text-red-500" />
          <span className="text-lg font-bold">즐겨찾기</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            총 <span className="font-semibold text-foreground">{favoritedPills.length}</span>개의 즐겨찾기
          </p>
          {favoritedPills.length > 0 && (
            <button
              onClick={clearAll}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted-foreground transition hover:bg-muted hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" /> 전체 삭제
            </button>
          )}
        </div>

        {favoritedPills.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-[2.5rem] border-2 border-dashed border-border bg-muted/30 py-24 text-center">
            <Heart className="h-12 w-12 text-muted-foreground opacity-30" />
            <p className="font-medium text-muted-foreground">즐겨찾기한 알약이 없습니다</p>
            <Link
              to="/"
              className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-soft transition hover:opacity-90"
            >
              알약 검색하러 가기
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favoritedPills.map((p) => (
              <div key={p.name} className="relative rounded-3xl bg-gradient-to-br from-card to-muted/40 p-5 shadow-card transition hover:-translate-y-1">
                <button
                  onClick={() => toggleFavorite(p.name)}
                  className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-card/80 shadow-card backdrop-blur transition hover:scale-110"
                  aria-label="즐겨찾기 해제"
                >
                  <Heart className="h-4 w-4 fill-red-500 text-red-500 transition" />
                </button>
                <div className="mb-4 flex items-center gap-3">
                  <div
                    className="h-12 w-12 rounded-2xl shadow-soft"
                    style={{ background: `linear-gradient(135deg, ${COLOR_SWATCH[p.color]}, white)` }}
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
        )}
      </main>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        © 2026 RX4U · 알약 이미지 인식 서비스
      </footer>
    </div>
  );
}
