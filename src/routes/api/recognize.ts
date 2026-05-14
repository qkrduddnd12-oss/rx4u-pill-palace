import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";

export const Route = createFileRoute("/api/recognize")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        try {
          const { image } = (await request.json()) as { image?: string };
          if (!image) return new Response("이미지가 없습니다", { status: 400 });

          const key = process.env.LOVABLE_API_KEY;
          if (!key) return new Response("LOVABLE_API_KEY 누락", { status: 500 });

          const gateway = createLovableAiGatewayProvider(key);
          const model = gateway("google/gemini-2.5-flash");

          const { text } = await generateText({
            model,
            messages: [
              {
                role: "system",
                content: `당신은 의약품(알약) 식별 전문가입니다. 제공된 알약 이미지를 분석하여 반드시 아래 JSON 형식만으로 응답하세요. 마크다운 코드블록 없이 순수 JSON만 반환하세요.

{
  "name": "추정 약물명 (식별 불가 시 '미상')",
  "category": "약물 카테고리 (예: 해열진통제, 항생제, 위장약, 고혈압약, 당뇨약, 영양제 등)",
  "appearance": {
    "color": "색상",
    "shape": "모양 (예: 원형, 타원형, 장방형, 캡슐형)",
    "imprint": "각인 문자 (없으면 '없음')",
    "size": "크기 (소/중/대)"
  },
  "ingredients": {
    "korean": ["성분명1", "성분명2"],
    "english": ["Ingredient1", "Ingredient2"]
  },
  "effects": ["효과1", "효과2"],
  "durInfo": {
    "level": "DUR 주요 점검 등급 또는 '해당정보없음'",
    "warnings": ["DUR 경고1"],
    "interactions": ["병용주의 약물1"],
    "contraindications": ["금기 대상1"]
  },
  "dopingInfo": {
    "prohibited": false,
    "substance": "금지 성분명 (해당 없으면 '해당 없음')",
    "details": "도핑금지 관련 설명"
  },
  "precautions": ["주의사항1", "주의사항2"]
}`,
              },
              {
                role: "user",
                content: [
                  { type: "text", text: "이 알약을 식별해 주세요." },
                  { type: "image", image: image },
                ],
              },
            ],
          });

          const cleaned = text.trim().replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
          const analysis = JSON.parse(cleaned);
          return Response.json({ result: analysis });
        } catch (e) {
          const msg = e instanceof Error ? e.message : "알 수 없는 오류";
          return new Response(msg, { status: 500 });
        }
      },
    },
  },
});
