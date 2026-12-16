// WhatsApp sign-in for preamble.co.za.
// 1. waStart: the reader gives a South African mobile number; we send a 6-digit code to it on WhatsApp
//    (Meta's WhatsApp Cloud API, an approved "authentication" template).
// 2. waVerify: the reader types the code; if it matches, we return a Firebase custom token and the site
//    signs them in with it. Firebase then keeps them signed in on that device, so returning readers
//    don't cost another message.
// Secrets (set once from Terminal, never in code):
//   firebase functions:secrets:set WA_TOKEN      (Meta permanent access token)
//   firebase functions:secrets:set WA_PHONE_ID   (the WhatsApp phone number ID from Meta)
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();
const WA_TOKEN = defineSecret("WA_TOKEN");
const WA_PHONE_ID = defineSecret("WA_PHONE_ID");
const WA_TEMPLATE = defineString("WA_TEMPLATE", { default: "preamble_login" });
const WA_LANG = defineString("WA_LANG", { default: "en" });

const OPTS = { region: "europe-west1", cors: ["https://preamble.co.za", "https://www.preamble.co.za"], secrets: [WA_TOKEN, WA_PHONE_ID], maxInstances: 5 };
const TTL = 10 * 60 * 1000;          // a code works for 10 minutes
const MAX_TRIES = 5;                 // wrong guesses before the code is thrown away
const MAX_SENDS_PER_HOUR = 3;        // codes per number per hour (each one costs a WhatsApp message)

// South African mobile numbers only: 082 123 4567, +27 82 123 4567, 27821234567 -> +27821234567
function saNumber(raw) {
  let d = String(raw || "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0")) d = "27" + d.slice(1);
  return /^27[6-8]\d{8}$/.test(d) ? "+" + d : null;
}
const hash = (code, phone) => crypto.createHash("sha256").update(phone + ":" + code).digest("hex");
const bad = (res, status, error) => res.status(status).json({ error });

exports.waStart = onRequest(OPTS, async (req, res) => {
  if (req.method !== "POST") return bad(res, 405, "post-only");
  const phone = saNumber(req.body && req.body.phone);
  if (!phone) return bad(res, 400, "bad-number");
  const ref = db.collection("waCodes").doc(phone);   // server-only: no Firestore rule lets the site read it
  const now = Date.now();
  const prev = (await ref.get()).data() || {};
  const sends = (prev.sends || []).filter((t) => now - t < 3600e3);
  if (sends.length >= MAX_SENDS_PER_HOUR) return bad(res, 429, "too-many");
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0");
  const r = await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_ID.value()}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WA_TOKEN.value()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: phone.slice(1), type: "template",
      template: { name: WA_TEMPLATE.value(), language: { code: WA_LANG.value() }, components: [
        { type: "body", parameters: [{ type: "text", text: code }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
      ] },
    }),
  });
  if (!r.ok) { console.error("whatsapp send failed", r.status, await r.text()); return bad(res, 502, "send-failed"); }
  await ref.set({ h: hash(code, phone), exp: now + TTL, tries: 0, sends: sends.concat(now) });
  res.json({ ok: true });
});

exports.waVerify = onRequest(OPTS, async (req, res) => {
  if (req.method !== "POST") return bad(res, 405, "post-only");
  const phone = saNumber(req.body && req.body.phone);
  const code = String((req.body && req.body.code) || "").replace(/\D/g, "");
  if (!phone || code.length !== 6) return bad(res, 400, "bad-input");
  const ref = db.collection("waCodes").doc(phone);
  const d = (await ref.get()).data();
  if (!d || !d.h || Date.now() > d.exp) return bad(res, 410, "expired");
  if (d.tries >= MAX_TRIES) { await ref.update({ h: null }); return bad(res, 429, "too-many"); }
  const ok = crypto.timingSafeEqual(Buffer.from(hash(code, phone)), Buffer.from(d.h));
  if (!ok) { await ref.update({ tries: (d.tries || 0) + 1 }); return bad(res, 401, "wrong-code"); }
  await ref.update({ h: null });
  // one Firebase account per number, so follows and saves come back on any device
  let user;
  try { user = await admin.auth().getUserByPhoneNumber(phone); }
  catch (e) { if (e.code !== "auth/user-not-found") throw e; user = await admin.auth().createUser({ phoneNumber: phone }); }
  res.json({ token: await admin.auth().createCustomToken(user.uid, { via: "whatsapp" }) });
});
