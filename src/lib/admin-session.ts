import "server-only";

import { redirect } from "next/navigation";

import { getSupabaseServer } from "@/lib/supabase-server";

export const getAdminUser = async () => {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.app_metadata?.role !== "admin") {
    return null;
  }

  return user;
};

export const requireAdmin = async () => {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  if (user.app_metadata?.role !== "admin") {
    redirect("/admin/forbidden");
  }

  return user;
};
