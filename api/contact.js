/* Contact form sender (Vercel serverless function at /api/contact).
   Takes the website form and emails it to CONTACT_TO (info@kulugroup.co.za)
   through your own mailbox over SMTP. No form service in between.

   Set these once in Vercel → Project → Settings → Environment Variables:
     SMTP_HOST   e.g. smtp.gmail.com, smtp.office365.com or mail.kulugroup.co.za
     SMTP_PORT   465 (SSL) or 587 (STARTTLS)
     SMTP_USER   the mailbox that sends, e.g. info@kulugroup.co.za
     SMTP_PASS   its password or app password
     CONTACT_TO  optional, defaults to info@kulugroup.co.za
*/
const nodemailer = require("nodemailer");

const TO = process.env.CONTACT_TO || "info@kulugroup.co.za";
const ALLOWED_HOSTS = [/^kulugroup\.co\.za$/, /^www\.kulugroup\.co\.za$/, /\.vercel\.app$/, /^localhost$/, /^127\.0\.0\.1$/];
const TYPES = ["Tell me when you open", "I want a KULU", "Bring KULU to my site", "Own a KULU franchise"];
const LIMITS = { name: 120, email: 200, phone: 40, site: 160, message: 4000, enquiry_type: 60 };

function clean(v, max) {
  return String(v == null ? "" : v).replace(/\u0000/g, "").trim().slice(0, max);
}
function oneLine(v) { return v.replace(/[\r\n]+/g, " "); }
function esc(v) {
  return v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function originOk(req) {
  const o = req.headers.origin || req.headers.referer;
  if (!o) return true; // some privacy tools strip it; the honeypot and validation still apply
  try { return ALLOWED_HOSTS.some((re) => re.test(new URL(o).hostname)); } catch (e) { return false; }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ ok: false, error: "method" }); }
  if (!originOk(req)) return res.status(403).json({ ok: false, error: "origin" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  // Spam trap: real people never fill this hidden field. Pretend it worked.
  if (clean(body._gotcha, 200)) return res.status(200).json({ ok: true });

  const f = {};
  Object.keys(LIMITS).forEach((k) => { f[k] = clean(body[k], LIMITS[k]); });
  if (!TYPES.includes(f.enquiry_type)) f.enquiry_type = "Website enquiry";
  if (!f.name) return res.status(400).json({ ok: false, error: "name" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return res.status(400).json({ ok: false, error: "email" });

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return res.status(503).json({ ok: false, error: "not_configured" });

  const port = Number(SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });

  const rows = [["Enquiry", f.enquiry_type], ["Name", f.name], ["Email", f.email], ["Phone", f.phone], ["Site or business", f.site], ["Message", f.message]]
    .filter((r) => r[1]);
  const text = rows.map((r) => r[0] + ": " + r[1]).join("\n") + "\n\nSent from the form on kulugroup.co.za. Reply to this email to answer " + f.name + ".";
  const html = '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:15px;border-collapse:collapse">' +
    rows.map((r) => '<tr><td style="color:#666;vertical-align:top;white-space:nowrap"><b>' + r[0] + '</b></td><td style="white-space:pre-wrap">' + esc(r[1]) + "</td></tr>").join("") +
    '</table><p style="font-family:Arial,sans-serif;color:#888;font-size:13px">Sent from the form on kulugroup.co.za. Reply to this email to answer ' + esc(f.name) + ".</p>";

  try {
    await transporter.sendMail({
      from: { name: "KULU website", address: SMTP_USER },
      to: TO,
      replyTo: { name: oneLine(f.name), address: oneLine(f.email) },
      subject: oneLine("KULU website: " + f.enquiry_type + " from " + f.name),
      text, html
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("contact form send failed:", err && err.message);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
};
