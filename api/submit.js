// Missed call calculator lead form: forwards the lead to the GoHighLevel inbound webhook.
// The webhook URL lives in the GHL_CALCULATOR_WEBHOOK environment variable, never in page code.

const text = (v, max) => String(v == null ? "" : v).trim().slice(0, max || 200);
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const url = process.env.GHL_CALCULATOR_WEBHOOK;
  if (!url) {
    res.status(500).json({ error: "Form is not configured" });
    return;
  }

  const b = req.body || {};

  // Spam trap: real visitors never fill the hidden "company" field.
  if (text(b.company)) {
    res.status(200).json({ ok: true });
    return;
  }

  const firstName = text(b.firstName, 80);
  const email = text(b.email, 160);
  if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please add your name and a valid email address." });
    return;
  }

  // Same field names as the original ROI calculator, so the existing GHL workflow keeps working.
  const payload = {
    firstName,
    email,
    phone: text(b.phone, 40),
    source: "roi-calculator",
    page: "futuradigital.app/missed-call-calculator",
    leads_per_month: num(b.leads_per_month),
    missed_lead_percentage: num(b.missed_lead_percentage),
    conversion_rate: num(b.conversion_rate),
    average_job_value: num(b.average_job_value),
    recovery_rate: num(b.recovery_rate),
    lost_revenue_per_month: num(b.lost_revenue_per_month),
    recovered_revenue_per_month: num(b.recovered_revenue_per_month),
    annual_revenue_uplift: num(b.annual_revenue_uplift),
  };

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) throw new Error("Webhook returned " + r.status);
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("calculator submit failed", err && err.message);
    res.status(502).json({ error: "Something went wrong sending your details." });
  }
};
