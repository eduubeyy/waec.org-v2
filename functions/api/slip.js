export async function onRequest(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin");

  const corsHeaders = {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ success: false, message: "Method Not Allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    const targetId = body.id ? body.id.trim() : null;

    if (!targetId) {
      return new Response(JSON.stringify({ success: false, message: "Missing pointer descriptor tracking string" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const rtdb = env.FIREBASE_RTDB_URL;
    const secret = env.FIREBASE_SECRET;

    if (!rtdb || !secret) {
      return new Response(JSON.stringify({ success: false, message: "Database link reference parameter missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const cleanedRtdb = rtdb.endsWith("/") ? rtdb.slice(0, -1) : rtdb;
    
    let matchedData = null;
    let targetBranch = "WAEC_DATA";

    const fetchUrl = `${cleanedRtdb}/Exam_Data/${targetBranch}.json?auth=${secret}`;
    const response = await fetch(fetchUrl);
    
    if (response.ok) {
      const fullBranchNode = await response.json();
      if (fullBranchNode) {
        if (fullBranchNode[targetId]) {
          matchedData = { ...fullBranchNode[targetId], secureId: targetId };
        } else {
          for (const secureId in fullBranchNode) {
            const currentRecord = fullBranchNode[secureId];
            if (currentRecord && (String(currentRecord.exam_number) === String(targetId) || String(currentRecord.success_code) === String(targetId))) {
              matchedData = { ...currentRecord, secureId: secureId };
              break;
            }
          }
        }
      }
    }

    if (!matchedData) {
      return new Response(JSON.stringify({ success: false, message: "Requested secure node tracking profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    matchedData.examBody = "waec";

    return new Response(JSON.stringify({ success: true, data: matchedData }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (err) {
    return new Response(JSON.stringify({ success: false, message: "Fatal transaction processor error execution thread aborted" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
}
