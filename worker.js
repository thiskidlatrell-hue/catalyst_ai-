export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return new Response("Catalyst AI Proxy is running.", {
        status: 200,
        headers: cors
      });
    }

    try {
      if (!env.GEMINI_API_KEY) {
        return new Response(JSON.stringify({ error: "Missing GEMINI_API_KEY secret" }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const body = await request.json();
      const prompt = String(body.prompt || "").trim();
      if (!prompt) {
        return new Response(JSON.stringify({ error: "Missing prompt" }), {
          status: 400,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const sys = `You are Catalyst AI by ChangeAI, a chemistry tutor. Mode: ${body.mode || "standard"}. Plan: ${body.tier || "free"}. Give accurate chemistry help with balanced equations and clear units.`;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ role: "user", parts: [{ text: prompt.slice(0, 4000) }] }]
        })
      });

      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "No response text returned.";

      return new Response(JSON.stringify({ reply }), {
        status: res.ok ? 200 : res.status,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: "Proxy request failed" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }
  }
};

