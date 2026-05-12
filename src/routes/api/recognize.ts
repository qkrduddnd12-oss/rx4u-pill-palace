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
                content:
                  "당신은 의약품(알약) 식별 전문가입니다. 제공된 알약 이미지를 분석하여 다음 정보를 한국어로 친절하게 제공하세요: 1) 알약의 외형(색상, 모양, 각인) 2) 추정되는 약물명 또는 종류 3) 일반적인 용도 4) 주의사항. 확신할 수 없는 경우 반드시 약사·의사 상담을 권하세요. 반드시 마크다운 형식으로 깔끔하게 정리하세요.",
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

          return Response.json({ result: text });
        } catch (e) {
          const msg = e instanceof Error ? e.message : "알 수 없는 오류";
          return new Response(msg, { status: 500 });
        }
      },
    },
  },
});
