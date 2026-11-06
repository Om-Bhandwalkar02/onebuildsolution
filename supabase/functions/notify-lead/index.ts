// Emails the owner when a contact enquiry or quote request is saved.
//
// Optional — leads are stored (and visible in /admin) without it. It is called
// by a Supabase Database Webhook on INSERT into contact_submissions and
// quote_requests (see README), so the browser never touches the email key.
//
// Secrets (supabase secrets set ...):
//   RESEND_API_KEY   API key from resend.com
//   NOTIFY_TO        address that receives the alerts
//   NOTIFY_FROM      verified sender, e.g. "OneBuildSolution <hello@yourdomain.in>"
//   WEBHOOK_SECRET   random string; also set as the webhook's x-webhook-secret header

interface Payload {
  type: string;
  table: string;
  record: Record<string, string | number | null>;
}

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const inr = (n: unknown) => "₹" + Number(n).toLocaleString("en-IN");

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { type, table, record: r } = (await req.json()) as Payload;
  if (type !== "INSERT") return new Response("Ignored");

  let subject: string;
  let rows: [string, unknown][];

  if (table === "quote_requests") {
    subject = `New quote request — ${r.name} (${r.category})`;
    rows = [
      ["Name", r.name], ["Phone", r.phone], ["Email", r.email], ["Category", r.category],
      ["Size", r.size_label], ["Scope", r.scope_labels], ["Package", r.package_label],
      ["Timeline", r.timeline_label], ["Estimate", `${inr(r.estimate_low)} – ${inr(r.estimate_high)}`],
    ];
  } else if (table === "contact_submissions") {
    subject = `New enquiry — ${r.name} (${r.project_type})`;
    rows = [["Name", r.name], ["Phone", r.phone], ["Email", r.email], ["Project type", r.project_type], ["Message", r.message]];
  } else {
    return new Response("Ignored");
  }

  const html =
    `<table cellpadding="6" style="font:14px/1.5 system-ui,sans-serif">` +
    rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join("") +
    `</table>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: Deno.env.get("NOTIFY_FROM"),
      to: [Deno.env.get("NOTIFY_TO")],
      reply_to: r.email,
      subject,
      html,
    }),
  });

  return new Response(res.ok ? "Sent" : await res.text(), { status: res.ok ? 200 : 502 });
});
