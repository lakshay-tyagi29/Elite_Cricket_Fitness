const nodemailer = require("nodemailer");
const { createClient } = require("@supabase/supabase-js");

function createAdminClient() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

function getBaseUrl(req) {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/$/, "");
  }
  const protocol = req.headers["x-forwarded-proto"] || "https";
  return `${protocol}://${req.headers.host}`;
}

function createTransporter() {
  const gmailUser = String(process.env.GMAIL_USER || "").trim();
  const gmailPassword = String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailPassword
    }
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    return res.status(500).json({ error: "Missing backend environment variables" });
  }

  try {
    const { submissionId, leaderEmail } = req.body || {};
    if (!submissionId || !leaderEmail) {
      return res.status(400).json({ error: "submissionId and leaderEmail are required" });
    }

    const supabase = createAdminClient();
    const { data: submission, error } = await supabase
      .from("workout_submissions")
      .select("*")
      .eq("id", submissionId)
      .maybeSingle();

    if (error || !submission) {
      return res.status(404).json({ error: "Submission not found" });
    }

    const reviewUrl = `${getBaseUrl(req)}/approval.html?token=${encodeURIComponent(submission.review_token)}`;
    const transporter = createTransporter();
    await transporter.verify();

    await transporter.sendMail({
      from: `"Elite Cricket Fitness" <${String(process.env.GMAIL_USER || "").trim()}>`,
      to: leaderEmail,
      subject: `Elite Cricket Fitness Review Needed: ${submission.task_label}`,
      html: `
        <div style="font-family:Poppins,Arial,sans-serif;background:#081120;color:#ffffff;padding:24px;">
          <h2 style="margin:0 0 12px;">Training proof needs review</h2>
          <p style="margin:0 0 12px;">An athlete uploaded a workout proof video and is waiting for your approval.</p>
          <p style="margin:0 0 8px;"><strong>Athlete:</strong> ${submission.athlete_email || "Private athlete"}</p>
          <p style="margin:0 0 8px;"><strong>Role:</strong> ${submission.role}</p>
          <p style="margin:0 0 8px;"><strong>Task:</strong> ${submission.task_label}</p>
          <p style="margin:0 0 20px;"><strong>Date:</strong> ${submission.tracker_date}</p>
          <a href="${reviewUrl}" style="display:inline-block;padding:14px 22px;border-radius:999px;background:#162E93;color:#ffffff;text-decoration:none;font-weight:700;">Open Review Page</a>
          <p style="margin:20px 0 0;color:#aeb8d8;">Use the review page to watch the video and choose Approved or Do Again.</p>
        </div>
      `
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Email could not be sent" });
  }
};
