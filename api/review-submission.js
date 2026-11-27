const { createClient } = require("@supabase/supabase-js");

function createAdminClient() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

module.exports = async (req, res) => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: "Missing backend environment variables" });
  }

  const supabase = createAdminClient();

  try {
    if (req.method === "GET") {
      const token = req.query?.token;
      if (!token) {
        return res.status(400).json({ error: "Missing review token" });
      }

      const { data: submission, error } = await supabase
        .from("workout_submissions")
        .select("*")
        .eq("review_token", token)
        .maybeSingle();

      if (error || !submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      const signed = await supabase.storage
        .from("workout-proofs")
        .createSignedUrl(submission.video_path, 60 * 30);

      if (signed.error) {
        return res.status(500).json({ error: "Could not generate secure video link" });
      }

      return res.status(200).json({
        submission: {
          ...submission,
          video_url: signed.data.signedUrl
        }
      });
    }

    if (req.method === "POST") {
      const { token, action } = req.body || {};
      if (!token || !action) {
        return res.status(400).json({ error: "Missing token or action" });
      }

      const nextStatus = action === "approved" ? "approved" : action === "do_again" ? "do_again" : null;
      if (!nextStatus) {
        return res.status(400).json({ error: "Invalid action" });
      }

      const { data: submission, error } = await supabase
        .from("workout_submissions")
        .update({
          status: nextStatus,
          review_notes: nextStatus === "approved" ? "Coach approved this workout proof." : "Coach requested a fresh upload for this task.",
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq("review_token", token)
        .select("*")
        .maybeSingle();

      if (error || !submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      return res.status(200).json({ ok: true, submission });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Unexpected error" });
  }
};
