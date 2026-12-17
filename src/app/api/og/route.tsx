import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const monthly = req.nextUrl.searchParams.get("monthly") || "$0";
  const annual = req.nextUrl.searchParams.get("annual") || "$0";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 24, color: "#a5b4fc", fontWeight: 700 }}>
          METERLINE · TOKENTRIM
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: "#34d399" }}>
            Save {monthly}/mo
          </div>
          <div style={{ fontSize: 32, color: "#cbd5e1" }}>
            {annual}/yr potential LLM API savings
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#94a3b8" }}>
          Deterministic model downgrade, caching, batching, routing &amp; committed capacity
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
