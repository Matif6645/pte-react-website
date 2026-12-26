import { createClient } from "@supabase/supabase-js";

export async function requireAdmin(req, res, next) {
  try {
    const supabaseUrl =
      process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;

    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return res.status(503).json({
        success: false,
        error: "Authentication service is not configured.",
      });
    }

    // Extract Supabase access token
    const authorization = req.get("authorization") || "";

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      return res.status(401).json({
        success: false,
        error: "Authentication required.",
      });
    }

    const token = match[1];

    // Create a request-specific Supabase client
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    // Verify the authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired session.",
      });
    }

    // Retrieve the user's actual database role
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleError) {
      console.error("AI role verification failed:", roleError.message);

      return res.status(503).json({
        success: false,
        error: "Unable to verify permissions.",
      });
    }

    // Only administrators can access AI management
    if (roleData?.role !== "admin") {
      return res.status(403).json({
        success: false,
        error: "Administrator access required.",
      });
    }

    req.aiAdmin = {
      id: user.id,
      role: roleData.role,
    };

    next();
  } catch (error) {
    console.error("AI authentication error:", error.message);

    return res.status(503).json({
      success: false,
      error: "Authentication service unavailable.",
    });
  }
}
