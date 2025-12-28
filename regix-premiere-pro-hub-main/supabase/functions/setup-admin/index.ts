import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create admin client with service role
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const adminEmail = "regix@admin.com";
    const adminPassword = "2005admin";

    // Check if admin already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const adminExists = existingUsers?.users?.some((u) => u.email === adminEmail);

    if (adminExists) {
      return new Response(
        JSON.stringify({ message: "Admin account already exists", success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create admin user
    const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: "Admin",
        phone_number: "admin",
      },
    });

    if (createError) {
      console.error("Error creating admin:", createError);
      throw createError;
    }

    console.log("Admin user created:", userData.user?.id);

    // The trigger will create profile and student records, but we need to:
    // 1. Delete the student record (admin shouldn't be a student)
    // 2. Update the role to admin

    if (userData.user) {
      // Wait a moment for trigger to complete
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Delete student record for admin
      await supabaseAdmin.from("students").delete().eq("user_id", userData.user.id);

      // Update role from student to admin
      await supabaseAdmin
        .from("user_roles")
        .update({ role: "admin" })
        .eq("user_id", userData.user.id);

      console.log("Admin role assigned successfully");
    }

    return new Response(
      JSON.stringify({ 
        message: "Admin account created successfully!", 
        success: true,
        email: adminEmail 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in setup-admin:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message, success: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
