import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify the calling user is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Client for verifying the caller
    const callerClient = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser(token);

    if (callerError || !caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if caller is admin or super_admin
    const { data: roleCheck } = await callerClient
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .in("role", ["admin", "super_admin"])
      .maybeSingle();

    if (!roleCheck) {
      return new Response(JSON.stringify({ error: "Only admins can create users" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const email = String(body.email || '').trim().replace(/[<>'"`;\\]/g, '');
    const password = String(body.password || '');
    const displayName = String(body.displayName || '').trim().replace(/[<>'"`;\\]/g, '');
    const phone = body.phone ? String(body.phone).trim().replace(/[^+\d\s()-]/g, '') : null;
    const role = String(body.role || '').trim().replace(/[<>'"`;\\]/g, '');
    const organizationId = body.organizationId;

    if (!email || !password || !displayName || !role) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ error: "Invalid email format" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate role against allowed values
    const allowedRoles = ['admin', 'sales', 'storekeeper'];
    if (!allowedRoles.includes(role)) {
      return new Response(JSON.stringify({ error: "Invalid role" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get caller's organization if organizationId not provided
    let orgId = organizationId;
    if (!orgId) {
      const { data: callerProfile } = await callerClient
        .from("profiles")
        .select("organization_id")
        .eq("user_id", caller.id)
        .single();
      orgId = callerProfile?.organization_id;
    }

    // Enforce user limit
    if (orgId) {
      const { data: org } = await callerClient
        .from("organizations")
        .select("max_users")
        .eq("id", orgId)
        .single();

      const { count: currentUsers } = await callerClient
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId);

      if (org?.max_users != null && (currentUsers ?? 0) >= org.max_users) {
        return new Response(
          JSON.stringify({ error: `سقف تعداد کاربران (${org.max_users}) پر شده است` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Create user with admin API (does NOT affect caller's session)
    const { data: newUserData, error: createError } = await callerClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });

    if (createError) {
      return new Response(JSON.stringify({ error: createError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const newUserId = newUserData.user.id;

    // Update profile with organization
    await callerClient
      .from("profiles")
      .update({ display_name: displayName, phone: phone, organization_id: orgId })
      .eq("user_id", newUserId);

    // Set role (delete any existing first, then insert)
    await callerClient.from("user_roles").delete().eq("user_id", newUserId);
    await callerClient.from("user_roles").insert({ user_id: newUserId, role });

    return new Response(
      JSON.stringify({ success: true, userId: newUserId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
