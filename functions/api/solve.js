// /functions/api/solve.js - Fast Streaming Cloudflare Pages Backend for MathHub Pro AI Solver

const SYSTEM_PROMPT =
  "You are a fast, direct, accurate math solver. Output ONLY the clean mathematical solution in concise Markdown with LaTeX ($...$). " +
  "No conversational filler, no preamble, no internal thoughts. Keep steps crisp and short. Structure:\n### Given\n### Steps\n### Answer";

async function callGemini(url, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const body = await request.json();
    const rawInput = (body.rawInput || "").trim();
    const currentImageBase64 = body.currentImageBase64 || null;
    const mode = body.mode === "deep" ? "deep" : "fast";
    const wantStream = Boolean(body.stream);
    const apiKey = env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("API Key is missing in Cloudflare Environment Variables!");
    }
    if (!rawInput && !currentImageBase64) {
      return Response.json({ success: false, error: "Please enter a math problem or upload an image." }, { status: 400 });
    }

    const partsArray = [];
    if (currentImageBase64 && currentImageBase64.includes(",")) {
      const base64String = currentImageBase64.split(",")[1];
      const mimeType = (currentImageBase64.split(";")[0].split(":")[1] || "image/jpeg").trim();
      partsArray.push({ inlineData: { data: base64String, mimeType } });
      partsArray.push({
        text: rawInput
          ? `Problem: ${rawInput}`
          : "Solve all math problems shown in this image concisely step-by-step.",
      });
    } else {
      partsArray.push({ text: `Problem: ${rawInput}` });
    }

    // Primary: gemini-3.5-flash-lite with minimal thinking (lowest latency, near-off reasoning overhead).
    // Deep mode or fallback: gemini-3.6-flash with minimal/low thinking.
    const candidates =
      mode === "deep"
        ? [
            { model: "gemini-3.6-flash", level: "low" },
            { model: "gemini-3.5-flash-lite", level: "minimal" },
          ]
        : [
            { model: "gemini-3.5-flash-lite", level: "minimal" },
            { model: "gemini-3.6-flash", level: "minimal" },
          ];

    const makeBody = (level) => ({
      contents: [{ parts: partsArray }],
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      generationConfig: {
        thinkingConfig: { thinkingLevel: level },
        maxOutputTokens: mode === "deep" ? 1600 : 950,
      },
    });

    // Fast SSE streaming path (time-to-first-token ~0.5-1.5s)
    if (wantStream) {
      let lastErr = null;
      for (const c of candidates) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${c.model}:streamGenerateContent?alt=sse&key=${apiKey}`;
        try {
          const upstream = await callGemini(url, makeBody(c.level), 18000);
          if (!upstream.ok || !upstream.body) {
            const errTxt = await upstream.text().catch(() => "");
            lastErr = new Error(errTxt || `Upstream ${upstream.status}`);
            continue;
          }
          // Pass through clean text-only SSE stream
          const { readable, writable } = new TransformStream();
          const writer = writable.getWriter();
          const enc = new TextEncoder();
          const dec = new TextDecoder();

          (async () => {
            const reader = upstream.body.getReader();
            let buf = "";
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buf += dec.decode(value, { stream: true });
                const lines = buf.split("\n");
                buf = lines.pop() || "";
                for (const line of lines) {
                  if (!line.startsWith("data:")) continue;
                  const payload = line.slice(5).trim();
                  if (!payload || payload === "[DONE]") continue;
                  try {
                    const parsed = JSON.parse(payload);
                    const chunkText =
                      parsed?.candidates?.[0]?.content?.parts
                        ?.map((p) => (p.thought ? "" : p.text || ""))
                        .join("") || "";
                    if (chunkText) {
                      await writer.write(enc.encode(`data: ${JSON.stringify({ t: chunkText, m: c.model })}\n\n`));
                    }
                  } catch (_e) {}
                }
              }
              await writer.write(enc.encode("data: [DONE]\n\n"));
            } catch (err) {
              await writer.write(enc.encode(`data: ${JSON.stringify({ error: err.message })}\n\n`));
            } finally {
              await writer.close();
            }
          })();

          return new Response(readable, {
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              "Connection": "keep-alive",
            },
          });
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr || new Error("AI Solver request timed out. Please try again.");
    }

    // Standard JSON path (backward-compatible)
    let lastErr = null;
    for (const c of candidates) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${c.model}:generateContent?key=${apiKey}`;
      try {
        const res = await callGemini(url, makeBody(c.level), 18000);
        const data = await res.json();
        if (!res.ok) {
          lastErr = new Error(data.error?.message || "Google API Connection Failed");
          continue;
        }
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => (p.thought ? "" : p.text || ""))
            .join("") || "";
        if (!text) {
          lastErr = new Error("Empty model response");
          continue;
        }
        return Response.json({ success: true, result: text, model: c.model });
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Google API Connection Failed");
  } catch (error) {
    console.error("Backend Error:", error);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}
