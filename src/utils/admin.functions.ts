import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const deleteDummyUser = createServerFn({ method: "POST" })
  .validator((data: { profileId: string }) => data)
  .handler(async ({ data }) => {
    if (!data.profileId) {
      throw new Error("Missing profile ID.");
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("id", data.profileId)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }
    if (!profile) {
      throw new Error("Profile not found.");
    }

    const { error: deleteError } = await (supabaseAdmin.auth as any).admin.deleteUser(data.profileId);
    if (deleteError) {
      throw deleteError;
    }

    return { success: true };
  });

export const toggleProfileActive = createServerFn({ method: "POST" })
  .validator((data: { profileId: string; active: boolean }) => data)
  .handler(async ({ data }) => {
    if (!data.profileId) {
      throw new Error("Missing profile ID.");
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("id", data.profileId)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }
    if (!profile) {
      throw new Error("Profile not found.");
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ is_active: data.active })
      .eq("id", data.profileId);

    if (updateError) {
      throw updateError;
    }

    return { success: true };
  });
