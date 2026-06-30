import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useEffect } from "react";
import { RefreshCw, Plus, Calendar, Video, Upload, MessageCircle, CheckCircle2, Circle, Loader2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createProjectForUser, ensureProjectForUser } from "@/lib/portal";
import { initializePaystackCheckout } from "@/utils/payments.functions";


export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Zaytechy" }] }),
  component: Dashboard,
});

function fmtMoney(n: number | null | undefined) {
  return `$${Number(n ?? 0).toFixed(2)}`;
}
function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [openRequestDialog, setOpenRequestDialog] = useState(false);
  const [requestingProject, setRequestingProject] = useState(false);
  const [projectRequest, setProjectRequest] = useState({
    projectTitle: "",
    websiteType: "Modern SaaS product",
    websiteTypeCustom: "",
    businessGoal: "",
    budget: "",
    hasDomain: "",
    homepageDescription: "",
    hasAssets: "",
    websiteUrl: "",
    projectDescription: "",
    marketPositioning: "",
    vision: "",
    idealCustomer: "",
    techStack: "",
    deadline: "",
  });
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["portal", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      const [quotes, invoices, phases, assets] = await Promise.all([
        supabase.from("quotations").select("*").eq("project_id", project.id).order("created_at", { ascending: false }),
        supabase.from("invoices").select("*").eq("project_id", project.id).order("issued_at", { ascending: false }),
        supabase.from("roadmap_phases").select("*").eq("project_id", project.id).order("order_index"),
        supabase.from("assets").select("*").eq("project_id", project.id).order("uploaded_at", { ascending: false }),
      ]);

      if (quotes.error) throw quotes.error;
      if (invoices.error) throw invoices.error;
      if (phases.error) throw phases.error;
      if (assets.error) throw assets.error;

      const phaseIds = (phases.data ?? []).map((phase) => phase.id);
      const tasks = phaseIds.length
        ? await supabase.from("tasks").select("id, done").in("phase_id", phaseIds)
        : { data: [], error: null };

      if (tasks.error) throw tasks.error;
      const pendingTasks = (tasks.data ?? []).filter((task) => !task.done).length;

      return {
        project,
        quote: quotes.data?.[0] ?? null,
        invoice: invoices.data?.[0] ?? null,
        phases: phases.data ?? [],
        assets: assets.data ?? [],
        pendingTasks,
      };
    },
    retry: false,
  });

  // Subscribe to realtime changes for this user's project so admin updates reflect immediately
  useEffect(() => {
    const projectId = data?.project?.id;
    if (!projectId) return;

    const phaseIds = (data?.phases ?? []).map((phase: any) => phase.id).filter(Boolean);
    const channel = supabase.channel(`portal-project-${projectId}`);

    const invalidatePortal = async () => {
      await queryClient.invalidateQueries({ queryKey: ["portal", user.id] });
      await refetch();
    };

    channel.on("postgres_changes", { event: "*", schema: "public", table: "projects", filter: `id=eq.${projectId}` }, invalidatePortal);
    channel.on("postgres_changes", { event: "*", schema: "public", table: "roadmap_phases", filter: `project_id=eq.${projectId}` }, invalidatePortal);

    if (phaseIds.length > 0) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `phase_id=in.(${phaseIds.join(",")})` }, invalidatePortal);
    }

    channel.on("postgres_changes", { event: "*", schema: "public", table: "invoices", filter: `project_id=eq.${projectId}` }, invalidatePortal);
    channel.on("postgres_changes", { event: "*", schema: "public", table: "quotations", filter: `project_id=eq.${projectId}` }, invalidatePortal);
    channel.on("postgres_changes", { event: "*", schema: "public", table: "assets", filter: `project_id=eq.${projectId}` }, invalidatePortal);

    void channel.subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch (e) {
        console.error("Failed to remove portal realtime channel", e);
      }
    };
  }, [data?.project?.id, data?.phases, queryClient, refetch, user.id]);

  async function createProject() {
    setRequestErrors({});
    setOpenRequestDialog(true);
  }

  function handleProjectRequestChange(field: string, value: string) {
    setProjectRequest((prev) => ({ ...prev, [field]: value }));
    setRequestErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validateProjectRequest() {
    const errors: Record<string, string> = {};
    if (!projectRequest.projectTitle.trim()) errors.projectTitle = "Project title is required.";
    if (!projectRequest.websiteType.trim()) errors.websiteType = "Website type is required.";
    if (projectRequest.websiteType === "Other" && !projectRequest.websiteTypeCustom.trim()) {
      errors.websiteTypeCustom = "Please describe your custom site type.";
    }
    if (!projectRequest.businessGoal.trim()) errors.businessGoal = "Business goal is required.";
    if (!projectRequest.budget.trim() || Number(projectRequest.budget) <= 0) errors.budget = "Enter a valid budget.";
    if (!projectRequest.hasDomain.trim()) errors.hasDomain = "Please select an option.";
    if (!projectRequest.homepageDescription.trim()) errors.homepageDescription = "Homepage direction is required.";
    if (!projectRequest.projectDescription.trim()) errors.projectDescription = "Project description is required.";
    if (!projectRequest.marketPositioning.trim()) errors.marketPositioning = "Market positioning is required.";
    if (!projectRequest.vision.trim()) errors.vision = "Project vision is required.";
    if (!projectRequest.idealCustomer.trim()) errors.idealCustomer = "Ideal customer is required.";
    if (!projectRequest.hasAssets.trim()) errors.hasAssets = "Please select an option.";
    setRequestErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitProjectRequest() {
    if (!validateProjectRequest()) return;
    setRequestingProject(true);
    try {
      await createProjectForUser(user.id, {
        name: projectRequest.projectTitle || "New project request",
        project_type:
          projectRequest.websiteType === "Other"
            ? projectRequest.websiteTypeCustom || projectRequest.websiteType
            : projectRequest.websiteType,
        budget: Number(projectRequest.budget) || 0,
        status: "Pending",
        business_goal: projectRequest.businessGoal,
        timeline_date: projectRequest.deadline || null,
      });
      queryClient.invalidateQueries({ queryKey: ["portal", user.id] });
      queryClient.invalidateQueries({ queryKey: ["projects-detailed", user.id] });
      setOpenRequestDialog(false);
      navigate({ to: "/projects" });
    } catch (error) {
      console.error(error);
      setRequestErrors({ submit: "Unable to submit request. Please try again." });
    } finally {
      setRequestingProject(false);
    }
  }

  const initializePaystackCheckoutFn = useServerFn(initializePaystackCheckout);

  async function makePayment() {
    const invoice = data?.invoice;
    const quote = data?.quote;
    const invoiceAmount = Number(invoice?.amount ?? 0);
    const invoicePaid = Number(invoice?.amount_paid ?? 0);
    const quoteAmount = Number(quote?.amount ?? 0);
    const invoiceDue = invoice && invoiceAmount > 0 ? Math.max(invoiceAmount - invoicePaid, 0) : 0;
    const dueAmount = invoiceDue > 0
      ? invoiceDue
      : quote && (quote.status === "Sent" || quote.status === "Approved")
      ? quoteAmount
      : 0;

    if (dueAmount <= 0) {
      navigate({ to: "/payments" });
      return;
    }

    const email = user.email ?? "";
    if (!email) {
      toast.error("Your account needs an email address to complete payment.");
      return;
    }

    const fullName = String(user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "");
    const projectId = data?.project?.id;
    if (!projectId) {
      toast.error("Unable to start payment: no project found.");
      return;
    }

    try {
      setPaymentLoading(true);
      const result = (await initializePaystackCheckoutFn({
        data: {
          invoiceId: invoice?.id,
          quoteId: invoice ? undefined : quote?.id,
          projectId,
          amount: dueAmount,
          email,
          name: fullName,
          callbackPath: "/_authenticated/payments",
        },
      } as any)) as { authorizationUrl: string };

      if (!result?.authorizationUrl) {
        throw new Error("Paystack did not return a checkout URL.");
      }

      window.location.href = result.authorizationUrl;
    } catch (error) {
      console.error("Failed to start Paystack payment", error);
      toast.error("Unable to initiate payment. Please try again later.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function uploadAsset(file: File) {
    if (!data?.project?.id) return;
    setUploading(true);
    const { error } = await supabase.from("assets").insert({
      project_id: data.project.id,
      name: file.name,
      file_url: file.name,
    });
    setUploading(false);
    if (error) throw error;
    await refetch();
    await queryClient.invalidateQueries({ queryKey: ["portal", user.id] });
  }

  function openAssetPicker() {
    fileInputRef.current?.click();
  }

  const name = (user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "there";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 lg:px-10 py-8 max-w-7xl">
        <h1 className="font-display text-2xl font-semibold">Dashboard error</h1>
        <pre className="mt-4 rounded-lg border border-border/60 bg-background/80 p-4 text-sm text-red-500 overflow-x-auto">
          {String(error.message || error)}
        </pre>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="px-6 lg:px-10 py-8 max-w-7xl">
        <h1 className="font-display text-2xl font-semibold">Dashboard</h1>
        <p className="mt-4 text-sm text-muted-foreground">No project data found.</p>
      </div>
    );
  }

  const { project, quote, invoice, phases, assets, pendingTasks } = data;
  const invoiceAmount = Number(invoice?.amount ?? 0);
  const invoicePaid = Number(invoice?.amount_paid ?? 0);
  const quoteAmount = Number(quote?.amount ?? 0);
  const invoiceDue = invoice && invoiceAmount > 0 ? Math.max(invoiceAmount - invoicePaid, 0) : 0;
  const balance = invoiceDue > 0
    ? invoiceDue
    : quote && (quote.status === "Sent" || quote.status === "Approved")
    ? quoteAmount
    : 0;
  const displayBudget = quoteAmount > 0 ? quoteAmount : Number(project.budget ?? 0);

  return (
    <div className="px-6 lg:px-10 py-8 max-w-7xl">
      {/* Breadcrumb + greeting */}
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Client Portal / Overview
      </p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">
        Welcome back, <span className="text-gradient">{name}</span>.
      </h1>

      {/* Header bar */}
      <div className="mt-8 surface-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Project Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your website build and track progress in real-time.
          </p>
          <p className="text-xs text-muted-foreground font-mono mt-2">
            Last synced: {new Date(project.last_synced_at).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="bg-transparent"
            onClick={async () => {
              await supabase.from("projects").update({ last_synced_at: new Date().toISOString() }).eq("id", project.id);
              await refetch();
              await queryClient.invalidateQueries({ queryKey: ["portal", user.id] });
            }}
          >
            <RefreshCw className={`size-4 mr-1.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button size="sm" onClick={createProject}>
            <Plus className="size-4 mr-1.5" /> Start New Project
          </Button>
        </div>
      </div>

      <Dialog open={openRequestDialog} onOpenChange={setOpenRequestDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request a New Project</DialogTitle>
            <DialogDescription>
              Submit a project request and our team will review it before creating your dedicated project workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <label className="text-sm font-medium">Project title</label>
              <Input
                value={projectRequest.projectTitle}
                onChange={(event) => handleProjectRequestChange("projectTitle", event.target.value)}
                placeholder="Ex: Redesign company website"
                className="mt-2"
              />
              {requestErrors.projectTitle ? <p className="text-sm text-destructive mt-1">{requestErrors.projectTitle}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Website type</label>
              <select
                value={projectRequest.websiteType}
                onChange={(event) => handleProjectRequestChange("websiteType", event.target.value)}
                className="mt-2 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option>Modern SaaS product</option>
                <option>Brand site</option>
                <option>Landing page</option>
                <option>eCommerce store</option>
                <option>Marketing site</option>
                <option>Other</option>
              </select>
              {requestErrors.websiteType ? <p className="text-sm text-destructive mt-1">{requestErrors.websiteType}</p> : null}
            </div>
            {projectRequest.websiteType === "Other" ? (
              <div>
                <label className="text-sm font-medium">Custom site type</label>
                <Input
                  value={projectRequest.websiteTypeCustom}
                  onChange={(event) => handleProjectRequestChange("websiteTypeCustom", event.target.value)}
                  placeholder="Describe the type of project"
                  className="mt-2"
                />
                {requestErrors.websiteTypeCustom ? <p className="text-sm text-destructive mt-1">{requestErrors.websiteTypeCustom}</p> : null}
              </div>
            ) : null}
            <div>
              <label className="text-sm font-medium">Business goal</label>
              <Textarea
                value={projectRequest.businessGoal}
                onChange={(event) => handleProjectRequestChange("businessGoal", event.target.value)}
                placeholder="What do you want this project to accomplish?"
                className="mt-2"
                rows={3}
              />
              {requestErrors.businessGoal ? <p className="text-sm text-destructive mt-1">{requestErrors.businessGoal}</p> : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Budget</label>
                <Input
                  type="number"
                  value={projectRequest.budget}
                  onChange={(event) => handleProjectRequestChange("budget", event.target.value)}
                  placeholder="500"
                  className="mt-2"
                />
                {requestErrors.budget ? <p className="text-sm text-destructive mt-1">{requestErrors.budget}</p> : null}
              </div>
              <div>
                <label className="text-sm font-medium">Deadline</label>
                <Input
                  type="date"
                  value={projectRequest.deadline}
                  onChange={(event) => handleProjectRequestChange("deadline", event.target.value)}
                  className="mt-2"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Do you already own a domain?</label>
                <select
                  value={projectRequest.hasDomain}
                  onChange={(event) => handleProjectRequestChange("hasDomain", event.target.value)}
                  className="mt-2 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="">Choose an option</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
                {requestErrors.hasDomain ? <p className="text-sm text-destructive mt-1">{requestErrors.hasDomain}</p> : null}
              </div>
              <div>
                <label className="text-sm font-medium">Website URL (if available)</label>
                <Input
                  value={projectRequest.websiteUrl}
                  onChange={(event) => handleProjectRequestChange("websiteUrl", event.target.value)}
                  placeholder="https://"
                  className="mt-2"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">What should be on your homepage?</label>
              <Textarea
                value={projectRequest.homepageDescription}
                onChange={(event) => handleProjectRequestChange("homepageDescription", event.target.value)}
                placeholder="Describe the core pages, features, or tone you want on the homepage"
                className="mt-2"
                rows={3}
              />
              {requestErrors.homepageDescription ? <p className="text-sm text-destructive mt-1">{requestErrors.homepageDescription}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Project description</label>
              <Textarea
                value={projectRequest.projectDescription}
                onChange={(event) => handleProjectRequestChange("projectDescription", event.target.value)}
                placeholder="Summarize the scope and must-have features."
                className="mt-2"
                rows={3}
              />
              {requestErrors.projectDescription ? <p className="text-sm text-destructive mt-1">{requestErrors.projectDescription}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Market positioning</label>
              <Textarea
                value={projectRequest.marketPositioning}
                onChange={(event) => handleProjectRequestChange("marketPositioning", event.target.value)}
                placeholder="Who are you competing with and what makes you different?"
                className="mt-2"
                rows={2}
              />
              {requestErrors.marketPositioning ? <p className="text-sm text-destructive mt-1">{requestErrors.marketPositioning}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Vision</label>
              <Textarea
                value={projectRequest.vision}
                onChange={(event) => handleProjectRequestChange("vision", event.target.value)}
                placeholder="What should people feel when they visit your site?"
                className="mt-2"
                rows={2}
              />
              {requestErrors.vision ? <p className="text-sm text-destructive mt-1">{requestErrors.vision}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Ideal customer</label>
              <Textarea
                value={projectRequest.idealCustomer}
                onChange={(event) => handleProjectRequestChange("idealCustomer", event.target.value)}
                placeholder="Who is your ideal customer?"
                className="mt-2"
                rows={2}
              />
              {requestErrors.idealCustomer ? <p className="text-sm text-destructive mt-1">{requestErrors.idealCustomer}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium">Do you have assets ready?</label>
              <select
                value={projectRequest.hasAssets}
                onChange={(event) => handleProjectRequestChange("hasAssets", event.target.value)}
                className="mt-2 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="">Choose an option</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
              {requestErrors.hasAssets ? <p className="text-sm text-destructive mt-1">{requestErrors.hasAssets}</p> : null}
            </div>
          </div>
          {requestErrors.submit ? <p className="text-sm text-destructive">{requestErrors.submit}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenRequestDialog(false)}>
              Cancel
            </Button>
            <Button onClick={submitProjectRequest} disabled={requestingProject}>
              {requestingProject ? "Submitting…" : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stat cards */}
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Project Status" value={project.status} accent />
        <StatCard label="Est. Completion" value={fmtDate(project.est_completion ?? project.timeline_date)} />
        <StatCard label="Quotation Status" value={quote?.status ?? "—"} />
        <StatCard label="Pending Tasks" value={String(pendingTasks ?? 0)} />
      </div>

      <div className="mt-8 grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick summary */}
          <section className="surface-card p-6">
            <h3 className="font-display text-lg font-semibold">Quick Project Summary</h3>

            <div className="mt-4 grid sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-border/60 p-4 bg-background/30">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">
                  <Video className="size-3.5" /> Meeting Request
                </div>
                {project.meeting_status ? (
                  <>
                    <p className="mt-2 font-medium">Google Meet Kickoff</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Scheduled for: <span className="text-foreground">{project.meeting_time ? new Date(project.meeting_time).toLocaleString() : "—"}</span>
                    </p>
                    <div className="mt-3">
                      <Badge variant="default" className="bg-green-600">
                        ✓ Set Successfully
                      </Badge>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-2 font-medium">Google Meet Kickoff</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your call is requested for: <span className="text-foreground">{project.meeting_time ? new Date(project.meeting_time).toLocaleString() : "—"}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Status: <Badge variant="secondary" className="ml-1">{project.meeting_status ?? "Pending"}</Badge>
                    </p>
                    <div className="mt-4">
                      <Button asChild size="sm" className="w-full">
                        <Link to="/kickoff">Set Meeting Time</Link>
                      </Button>
                    </div>
                  </>
                )}
              </div>
              <div className="rounded-lg border border-border/60 p-4 bg-background/30">
                <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">
                  3-Month Business Goal
                </div>
                <p className="mt-2 italic text-muted-foreground">
                  {project.business_goal ? `"${project.business_goal}"` : '"Increase Sales"'}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-mono uppercase tracking-wide text-muted-foreground">Current Project</h4>
              <p className="font-display text-2xl font-semibold mt-2">{project.name}</p>
              <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
                <Field label="Type" value={project.project_type} />
                <Field label="Budget" value={fmtMoney(displayBudget)} />
                <Field label="Timeline" value={fmtDate(project.timeline_date)} />
              </div>
            </div>
          </section>

          {/* Current Quote / Invoice */}
          <section className="surface-card p-6">
            <h3 className="font-display text-lg font-semibold">Current Quote</h3>
            <div className="mt-4 grid sm:grid-cols-4 gap-4 text-sm">
              <Field label="Quote" value={fmtMoney(quote?.amount)} />
              <Field label="Status" value={quote?.status ?? "—"} />
              <Field label="Invoice #" value={invoice?.invoice_number ?? "—"} />
              <Field label="Amount Paid" value={fmtMoney(invoice?.amount_paid)} />
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground font-mono">Balance Due</p>
                <p className="font-display text-2xl font-semibold mt-1">{fmtMoney(balance)}</p>
              </div>
              <Button onClick={makePayment} disabled={balance <= 0 || paymentLoading}>
                {paymentLoading ? "Redirecting..." : <><CreditCard className="size-4 mr-1.5" /> Make Secure Payment</>}
              </Button>
            </div>
          </section>

          {/* Shared assets */}
          <section className="surface-card p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Shared Assets</h3>
              <Button size="sm" variant="outline" className="bg-transparent" onClick={openAssetPicker} disabled={uploading}>
                <Upload className="size-4 mr-1.5" /> Upload New Asset
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadAsset(file);
                  event.target.value = "";
                }}
              />
            </div>
            {assets.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No assets uploaded yet. Upload a file to share it with your project team.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border/60">
                {assets.map((a) => (
                  <li key={a.id} className="py-3 flex items-center justify-between text-sm">
                    <span>{a.name}</span>
                    <span className="text-muted-foreground font-mono text-xs">{fmtDate(a.uploaded_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <section className="surface-card p-6">
            <h3 className="font-display text-lg font-semibold">Need Help?</h3>
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-block size-2 rounded-full bg-emerald-400" />
              Your Project Manager is online.
            </div>
            <Button asChild className="mt-4 w-full" variant="outline">
              <Link to="/messages"><MessageCircle className="size-4 mr-1.5" /> Chat with Support</Link>
            </Button>
          </section>

          <section className="surface-card p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Project Roadmap</h3>
              <Badge variant="secondary" className="font-mono text-[10px]">LIVE</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Current phase is <span className="text-foreground font-medium">{project.current_phase}</span>. Estimated completion: {fmtDate(project.est_completion ?? project.timeline_date)}.
            </p>

            <ol className="mt-5 space-y-4">
              {phases.map((p) => {
                const isDone = p.status === "Completed";
                const isActive = p.status === "In progress" || p.status === "In Progress";
                return (
                  <li key={p.id} className="flex gap-3">
                    <div className="mt-0.5">
                      {isDone ? (
                        <CheckCircle2 className="size-5 text-primary" />
                      ) : isActive ? (
                        <Loader2 className="size-5 text-accent animate-spin" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm">{p.name}</p>
                        <span className={`text-[10px] font-mono uppercase tracking-wide ${isDone ? "text-primary" : isActive ? "text-accent" : "text-muted-foreground"}`}>{p.status}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`surface-card p-5 ${accent ? "ring-1 ring-primary/30" : ""}`}>
      <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 font-display text-xl font-semibold ${accent ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/50 bg-background/30 p-3">
      <p className="text-[10px] uppercase tracking-wide font-mono text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

