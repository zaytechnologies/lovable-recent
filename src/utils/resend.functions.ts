import { createServerFn } from "@tanstack/react-start";

const RESEND_API_KEY = process.env.RESEND_API_KEY || "re_Tn3DgjVt_HyZMen9bTFfuTM95yoecGZoT";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailHtml(subject: string, body: string) {
  const bodyHtml = body
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 18px;color:#475569;line-height:1.8;font-size:15px;">${escapeHtml(line)}</p>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f8fafc;padding:24px 0;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(15,23,42,0.08);">
            <tr>
              <td style="background:linear-gradient(135deg,#4338ca,#0ea5e9);padding:32px;text-align:center;color:#ffffff;">
                <p style="margin:0;font-size:14px;letter-spacing:0.2em;text-transform:uppercase;opacity:0.85;">Zaytechy</p>
                <h1 style="margin:16px 0 0;font-size:32px;line-height:1.1;">Professional project updates</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 24px;font-size:16px;font-weight:600;color:#0f172a;">${escapeHtml(subject)}</p>
                ${bodyHtml}
                <table cellpadding="0" cellspacing="0" role="presentation" style="margin:32px 0 0;">
                  <tr>
                    <td style="border-radius:999px;background:#4338ca;">
                      <a href="mailto:hello@zaytechy.com" style="display:inline-block;padding:12px 24px;color:#ffffff;text-decoration:none;font-weight:600;">Contact our team</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#f8fafc;padding:24px 32px;color:#64748b;font-size:13px;line-height:1.7;">
                <p style="margin:0 0 8px;font-weight:600;color:#0f172a;">Zaytechy</p>
                <p style="margin:0 0 8px;">A modern partner for websites, dashboards, and product launches.</p>
                <p style="margin:0;color:#94a3b8;">© ${new Date().getFullYear()} Zaytechy. All rights reserved.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function replaceTemplateTokens(text: string, name?: string) {
  const recipientName = name?.trim() || "there";
  return text.replace(/{{\s*name\s*}}/gi, recipientName);
}

export const sendResendEmail = createServerFn({ method: "POST" })
  .inputValidator((data: { to: string; subject: string; body: string; templateId: string; name?: string }) => data)
  .handler(async ({ data }) => {
    if (!RESEND_API_KEY) {
      throw new Error("Missing Resend API key. Set RESEND_API_KEY in your environment.");
    }

    const subject = replaceTemplateTokens(data.subject, data.name);
    const body = replaceTemplateTokens(data.body, data.name);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Zaytechy <hello@zaytechy.com>",
        to: [data.to],
        subject,
        html: buildEmailHtml(subject, body),
      }),
    });

    if (!response.ok) {
      const payload = await response.text();
      throw new Error(`Resend API error (${response.status}): ${payload}`);
    }

    return await response.json();
  });
