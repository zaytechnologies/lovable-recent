import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/kickoff")({
  component: KickoffPage,
});

function KickoffPage() {
  const navigate = useNavigate();
  const { user } = Route.useRouteContext();

  useEffect(() => {
    const handleMessage = async (e: MessageEvent) => {
      if (e.origin !== "https://cal.com") return;

      if (e.data?.type === "booked" || e.data?.type === "bookingSuccessful") {
        try {
          await supabase
            .from("projects")
            .update({ meeting_status: "Scheduled" })
            .eq("user_id", user.id);
        } catch (error) {
          console.error("Failed to update project meeting status", error);
        }

        navigate({ to: "/dashboard" });
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [navigate, user.id]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-4xl surface-card p-8 text-center space-y-6">
        <h1 className="font-display text-3xl font-bold">Almost there!</h1>
        <p className="text-muted-foreground">Schedule your 15-minute kickoff call to unlock your portal.</p>
        
        <div className="rounded-lg overflow-hidden border border-border/60 h-[600px]">
          <iframe
            src="https://cal.com/zay-technologies-cqiba0/15min?overlayCalendar=true"
            className="w-full h-full border-0"
            title="Cal.com Booking"
          />
        </div>
      </div>
    </div>
  );
}