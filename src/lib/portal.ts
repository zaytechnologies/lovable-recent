import { supabase } from "@/integrations/supabase/client";

const DEFAULT_PHASES = [
  { name: "Discovery & Planning", description: "Research, scoping and approval during the kickoff phase.", status: "In progress", order_index: 0 },
  { name: "UI/UX Design", description: "Creating interface concepts, responsive prototypes, and user journeys.", status: "Pending", order_index: 1 },
  { name: "Development", description: "Building the site, components and integrations based on the approved design.", status: "Pending", order_index: 2 },
  { name: "Testing & QA", description: "Rigorous bug testing and quality assurance before going live.", status: "Pending", order_index: 3 },
  { name: "Deployment", description: "Configuring servers and launching the project to the public.", status: "Pending", order_index: 4 },
];

export type ProjectCreationValues = {
  name?: string;
  project_type?: string;
  budget?: number;
  status?: string;
  current_phase?: string;
  business_goal?: string;
  timeline_date?: string | null;
  intake?: Record<string, any>;
};

export async function createProjectForUser(userId: string, values?: ProjectCreationValues) {
  const { data: created, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      name: values?.name ?? "New website project",
      project_type: values?.project_type ?? "Other",
      budget: values?.budget ?? 500,
      status: values?.status ?? "Pending",
      current_phase: values?.current_phase ?? "Discovery & Planning",
      business_goal: values?.business_goal ?? "",
      timeline_date: values?.timeline_date ?? null,
      intake: values?.intake ?? {},
      meeting_status: "Pending",
    })
    .select("*")
    .single();
  if (error || !created) throw error ?? new Error("Failed to create project");

  await supabase.from("roadmap_phases").insert(
    DEFAULT_PHASES.map((p) => ({ ...p, project_id: created.id })),
  );
  await supabase.from("quotations").insert({ project_id: created.id, amount: 0, status: "Pending" });
  await supabase.from("invoices").insert({ project_id: created.id, amount: 0, amount_paid: 0, status: "Unpaid" });

  return created;
}

export async function ensureProjectForUser(userId: string) {
  const { data: existing } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) return existing;

  return createProjectForUser(userId);
}
