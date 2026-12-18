const RESEND_ENDPOINT = "https://api.resend.com/emails";

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Email recovery is not configured.");

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Reset your parent portal password",
      text: `Use this link within 30 minutes to reset your password: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937"><h2>Password reset</h2><p>We received a request to reset your parent portal password.</p><p><a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#14532d;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p><p>This link expires in 30 minutes and can only be used once.</p><p>If you did not request this, ignore this email.</p></div>`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Email provider rejected message: ${response.status}`);
}
