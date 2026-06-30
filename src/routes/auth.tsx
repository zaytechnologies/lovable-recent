import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";
import { lovable } from "@/integrations/lovable";
import { sendResendEmail } from "@/utils/resend.functions";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).catch("signin"),
});

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  company: string;
  projectTitle: string;
  websiteType: string;
  websiteTypeCustom: string;
  businessGoal: string;
  businessGoalCustom: string;
  budget: string;
  hasDomain: string;
  homepageDescription: string;
  hasAssets: string;
  websiteUrl: string;
  projectDescription: string;
  marketPositioning: string;
  vision: string;
  idealCustomer: string;
  techStack: string;
  deadline: string;
  password: string;
  confirmPassword: string;
}

const TOTAL_STEPS = 22;
const QUESTIONS = [
  { group: "Personal Information", title: "What's your first name?", field: "firstName" },
  { group: "Personal Information", title: "What's your last name?", field: "lastName" },
  { group: "Personal Information", title: "What's your email address?", field: "email" },
  { group: "Contact Information", title: "What's your phone number?", field: "phone" },
  { group: "Contact Information", title: "Which country are you based in?", field: "country" },
  { group: "Contact Information", title: "Company name (optional)", field: "company" },
  { group: "Project Basics", title: "What's your project title?", field: "projectTitle" },
  { group: "Project Basics", title: "What type of website are you building?", field: "websiteType" },
  { group: "Project Basics", title: "What's your business goal for the next 3 months?", field: "businessGoal" },
  { group: "Project Basics", title: "What is your approximate budget?", field: "budget" },
  { group: "Technical Requirements", title: "Do you have domain and hosting?", field: "hasDomain" },
  { group: "Technical Requirements", title: "Describe your ideal homepage", field: "homepageDescription" },
  { group: "Technical Requirements", title: "Do you have existing assets or content?", field: "hasAssets" },
  { group: "Technical Requirements", title: "Current website URL (optional)", field: "websiteUrl" },
  { group: "Technical Requirements", title: "Detailed project description", field: "projectDescription" },
  { group: "Market & Vision", title: "How do you want to be positioned in the market?", field: "marketPositioning" },
  { group: "Market & Vision", title: "What's your vision for this project?", field: "vision" },
  { group: "Market & Vision", title: "Who is your ideal visitor/customer?", field: "idealCustomer" },
  { group: "Market & Vision", title: "Preferred tech stack (optional)", field: "techStack" },
  { group: "Market & Vision", title: "What's your project deadline?", field: "deadline" },
  { group: "Security", title: "Create a password (min 6 characters)", field: "password" },
  { group: "Security", title: "Confirm your password", field: "confirmPassword" },
];

const FIELD_PLACEHOLDERS: Record<string, string> = {
  firstName: "e.g. Maya",
  lastName: "e.g. Patel",
  email: "you@company.com",
  phone: "+1 (555) 123-4567",
  company: "e.g. Acme Labs",
  projectTitle: "e.g. Launch a customer portal",
  websiteType: "e.g. SaaS app, marketplace, or marketing site",
  websiteTypeCustom: "e.g. watch marketplace, law firm website, membership hub",
  businessGoal: "e.g. Generate more qualified leads in 90 days",
  businessGoalCustom: "e.g. Increase conversion rate by 15% from paid ads",
  homepageDescription: "e.g. Clear value props, strong call to action, trusted clients",
  websiteUrl: "https://example.com",
  projectDescription: "e.g. Build a secure dashboard for enterprise customers.",
  marketPositioning: "e.g. Premium, fast, secure, enterprise-ready.",
  vision: "e.g. A product that reduces onboarding time by 50%.",
  idealCustomer: "e.g. Product leaders at growth-stage SaaS companies.",
  techStack: "e.g. React, Supabase, Tailwind",
  deadline: "e.g. 60 days to launch",
  password: "••••••••",
  confirmPassword: "••••••••",
};

const FIELD_HINTS: Record<string, string> = {
  firstName: "Use the name we should use in your account and project updates.",
  lastName: "Enter the last name associated with your account.",
  email: "This is the address we'll use for sign in and project updates.",
  phone: "A business or mobile number for quick follow-up.",
  country: "Choose the country where your team is located.",
  company: "Add your company or brand name, if you have one.",
  projectTitle: "Short and memorable helps us understand your project at a glance.",
  websiteType: "Pick the type of site that best matches your product goals.",
  websiteTypeCustom: "Describe the exact site type if you selected Other.",
  businessGoal: "Tell us the outcome you want in the next quarter.",
  businessGoalCustom: "Describe your business goal in your own words.",
  budget: "Choose the range that reflects your investment priorities.",
  hasDomain: "Let us know if you already own a domain and hosting.",
  homepageDescription: "Share the main message visitors should see first.",
  hasAssets: "Tell us if you already have brand assets, copy, or visuals.",
  websiteUrl: "Paste your current site if you want us to review it.",
  projectDescription: "Describe the product, audience, and what success looks like.",
  marketPositioning: "How should your product feel compared to competitors?",
  vision: "What does a successful launch look like for your team?",
  idealCustomer: "Describe the customer or user who should love this product.",
  techStack: "Optional: share frameworks or tools you prefer.",
  deadline: "Choose the delivery window that works best for your launch.",
  password: "Use at least 6 characters for a stronger account.",
  confirmPassword: "Re-enter your password exactly as above.",
};

const BUDGET_OPTIONS = [
  { label: "$100", amount: 100 },
  { label: "$500", amount: 500 },
  { label: "$800+", amount: 800 },
  { label: "$1-5k", amount: 1000 },
  { label: "$5-10k", amount: 5000 },
  { label: "$10k+", amount: 10000 },
] as const;

function getPrediction(questionField: string | undefined, value: string, formData: FormData) {
  if (!questionField || !value) {
    return "Answer the question to unlock a live suggestion and preview.";
  }

  switch (questionField) {
    case "firstName":
    case "lastName":
      return `Nice to meet you, ${formData.firstName || formData.lastName}! We'll keep this account friendly and personal.`;
    case "email":
      return `We'll send your login link to ${value}. Use a work email for fast project follow-up.`;
    case "phone":
      return `Great, we'll use ${value} only for quick status updates and onboarding calls.`;
    case "company":
      return value
        ? `A ${value} project should feel polished, trusted, and ready to win customer confidence.`
        : "No company yet? That's fine — we'll build a brand-ready product anyway.";
    case "projectTitle":
      return `A project titled “${value}” should be built to make that idea feel effortless and high-quality.`;
    case "websiteType":
      return `A ${value} should be designed for clarity, fast adoption, and strong conversion.`;
    case "websiteTypeCustom":
      return `A custom site like ${value} should feel focused, clear, and built for your niche audience.`;
    case "businessGoal":
      return `This goal tells us what success looks like: ${value}. We'll keep every recommendation aligned with that.`;
    case "budget":
      return `A ${value} budget helps us choose the right scope, timeline, and delivery cadence for your launch.`;
    case "hasDomain":
      return value === "Yes"
        ? "Perfect — we can connect your existing domain and keep your launch fast."
        : "No problem. We can still plan a clean launch path and help you get a domain later.";
    case "homepageDescription":
      return `Your homepage should put ${value.split(" ").slice(0, 6).join(" ")} front and center.`;
    case "hasAssets":
      return value === "Yes"
        ? "Since you already have assets, we can focus on polish and consistency."
        : "We can help create strong brand visuals if you need them too.";
    case "websiteUrl":
      return value ? `We'll review ${value} for opportunities to improve messaging, speed, and conversion.` : "A current site link helps us understand your starting point.";
    case "projectDescription":
      return `This project sounds like: ${value.split(" ").slice(0, 10).join(" ")}... We can shape it into a complete product story.`;
    case "marketPositioning":
      return `Positioning as “${value}” will help your product stand out. We can make the experience match that tone.`;
    case "vision":
      return `Your vision is clear: ${value}. We'll keep the build aligned to that long-term direction.`;
    case "idealCustomer":
      return `This tells us who should feel understood by your product first: ${value}.`;
    case "techStack":
      return value
        ? `Using ${value} gives us a practical starting point for architecture and integrations.`
        : "No preferred stack yet? We'll recommend a modern option that matches your goals.";
    case "deadline":
      return `A ${value} deadline helps us set the right pace and a realistic release plan.`;
    case "password":
      return "Create a strong password to keep your account secure from the start.";
    case "confirmPassword":
      return "Confirming your password helps avoid sign-in friction later.";
    default:
      return "Answer the question to unlock a live suggestion and preview.";
  }
}

function getLivePreview(formData: FormData) {
  const title = formData.projectTitle || "Your next product launch";
  const type =
    formData.websiteType === "Other" && formData.websiteTypeCustom
      ? formData.websiteTypeCustom
      : formData.websiteType || "custom digital experience";
  const goal = formData.businessGoal || "a clear business outcome";
  const audience = formData.idealCustomer || "your ideal customer";
  const positioning = formData.marketPositioning || "a strong market position";
  const budgetLabel =
    BUDGET_OPTIONS.find((option) => option.label === formData.budget)?.label ||
    (formData.budget ? formData.budget : "a flexible budget");

  return {
    headline: `${title} — ${type}`,
    bullets: [
      `Focus: ${goal}`,
      `Target: ${audience}`,
      `Tone: ${positioning}`,
      `Budget: ${budgetLabel}`,
    ],
  };
}

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Zaytechy" },
      { name: "description", content: "Sign in or create your Zaytechy account." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const isSignup = mode === "signup";

  const [signinEmail, setSigninEmail] = useState("");
  const [signinPassword, setSigninPassword] = useState("");
  const [signinLoading, setSigninLoading] = useState(false);

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    country: "",
    company: "",
    projectTitle: "",
    websiteType: "SaaS Platform",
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
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const getAuthErrorMessage = (error: unknown) => {
    if (error instanceof Error) return error.message;
    if (typeof error === "object" && error !== null && "message" in error) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === "string") return message;
    }
    return "An unexpected authentication error occurred.";
  };

  const reportAuthError = (context: string, error: unknown) => {
    const message = getAuthErrorMessage(error);
    console.error(`[Auth] ${context}`, error);
    toast.error(message);
    return message;
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) navigate({ to: "/dashboard", replace: true });
      } catch (error) {
        reportAuthError("Session check failed", error);
      }
    };

    void checkSession();
  }, [navigate]);

  const handleSigninSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigninLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: signinEmail,
        password: signinPassword,
      });
      if (error) throw error;
      toast.success("Welcome back.");
      navigate({ to: "/dashboard" });
    } catch (err) {
      reportAuthError("Sign-in failed", err);
    } finally {
      setSigninLoading(false);
    }
  };

  const handleGoogle = async () => {
    setSigninLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      navigate({ to: "/dashboard" });
    } catch (err) {
      reportAuthError("Google sign-in failed", err);
      setSigninLoading(false);
    }
  };

  const validateCurrentStep = () => {
    const newErrors: Record<string, string> = {};
    const question = QUESTIONS[currentStep];

    if (!question) return true;

    const value = formData[question.field as keyof FormData];

    // Required field validation
    if (
      question.field !== "company" &&
      question.field !== "websiteUrl" &&
      question.field !== "techStack"
    ) {
      if (!value || (typeof value === "string" && !value.trim())) {
        newErrors[question.field] = "This field is required";
      }
    }

    // Email validation
    if (question.field === "email" && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        newErrors.email = "Please enter a valid email address";
      }
    }

    // Phone validation
    if (question.field === "phone" && value) {
      const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
      if (!phoneRegex.test(value)) {
        newErrors.phone = "Please enter a valid phone number";
      }
    }

    // URL validation
    if (question.field === "websiteUrl" && value) {
      try {
        new URL(value);
      } catch {
        newErrors.websiteUrl = "Please enter a valid URL";
      }
    }

    if (question.field === "websiteType" && formData.websiteType === "Other") {
      if (!formData.websiteTypeCustom.trim()) {
        newErrors.websiteType = "Please describe your custom site type.";
        newErrors.websiteTypeCustom = "Please describe your custom site type.";
      }
    }

    if (question.field === "businessGoal" && formData.businessGoal === "Other") {
      if (!formData.businessGoalCustom.trim()) {
        newErrors.businessGoal = "Please describe your business goal.";
        newErrors.businessGoalCustom = "Please describe your business goal.";
      }
    }

    // Password validation
    if (question.field === "password" && value && value.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    // Password confirmation match
    if (question.field === "confirmPassword") {
      if (value !== formData.password) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (!validateCurrentStep()) return;

    // Redirect if business goal is not decided yet
    if (QUESTIONS[currentStep]?.field === "businessGoal" && formData.businessGoal === "I don't know") {
      navigate({ to: "/thank-you" });
      return;
    }

    // Budget check redirect for low budgets
    if (
      QUESTIONS[currentStep]?.field === "budget" &&
      ["$100", "$500"].includes(formData.budget)
    ) {
      navigate({ to: "/thank-you" });
      return;
    }

    if (currentStep < TOTAL_STEPS - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleInputChange = (value: string) => {
    const question = QUESTIONS[currentStep];
    if (question) {
      setFormData((prev) => ({
        ...prev,
        [question.field]: value,
        ...(question.field === "businessGoal" && value !== "Other"
          ? { businessGoalCustom: "" }
          : {}),
      }));
      setErrors((prev) => ({
        ...prev,
        [question.field]: "",
      }));
    }
  };

  const handleInputChangeByField = (value: string, field: keyof FormData) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const getBudgetAmount = (budget: string) => {
    const match = BUDGET_OPTIONS.find((option) => option.label === budget);
    if (match) return match.amount;
    return parseBudgetValue(budget);
  };

  const parseBudgetValue = (budget: string) => {
    const normalized = budget.trim().toLowerCase();
    if (!normalized) return 0;

    const rangeMatch = normalized.match(/^(?:\$)?(\d+(?:\.\d+)?)[\s]*[-–][\s]*(\d+(?:\.\d+)?)(k?)$/);
    if (rangeMatch) {
      const first = Number(rangeMatch[1]);
      const suffix = rangeMatch[3];
      const value = Number.isFinite(first) ? first : 0;
      return suffix === "k" ? value * 1000 : value;
    }

    const valueMatch = normalized.match(/^(?:\$)?(\d+(?:\.\d+)?)(k?)(?:\+)?$/);
    if (!valueMatch) return 0;

    const amount = Number(valueMatch[1]);
    const suffix = valueMatch[2];
    if (!Number.isFinite(amount)) return 0;

    return suffix === "k" ? amount * 1000 : amount;
  };

  const parseDeadlineToDate = (deadline: string) => {
    if (!deadline) return null;
    
    // If it's the expedite option, add 1 day to today
    if (deadline.toLowerCase().includes("24-hour")) {
      const now = new Date();
      now.setDate(now.getDate() + 1);
      return now.toISOString().split("T")[0];
    }
    
    // Otherwise, it's already a date in YYYY-MM-DD format from the date picker
    // Validate it's a valid date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRegex.test(deadline)) {
      return deadline;
    }
    
    return null;
  };

  const sendWelcomeEmailFn = useServerFn(sendResendEmail);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateCurrentStep()) return;

    setLoading(true);
    try {
      const signupData = {
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: `${formData.firstName} ${formData.lastName}`,
            phone: formData.phone,
            country: formData.country,
            company: formData.company,
            project_title: formData.projectTitle,
            website_type:
              formData.websiteType === "Other"
                ? formData.websiteTypeCustom || formData.websiteType
                : formData.websiteType,
            business_goal:
              formData.businessGoal === "Other"
                ? formData.businessGoalCustom
                : formData.businessGoal,
            budget: getBudgetAmount(formData.budget),
            has_domain: formData.hasDomain,
            homepage_description: formData.homepageDescription,
            has_assets: formData.hasAssets,
            website_url: formData.websiteUrl,
            project_description: formData.projectDescription,
            market_positioning: formData.marketPositioning,
            vision: formData.vision,
            ideal_customer: formData.idealCustomer,
            tech_stack: formData.techStack,
            deadline: formData.deadline,
          },
        },
      };

      const { error } = await supabase.auth.signUp(signupData);
      if (error) throw error;

      // After signup, ensure a project exists and seed it with collected data
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (userId) {
        try {
          const project = await ensureProjectForUser(userId);
          const intake = {
            phone: formData.phone,
            country: formData.country,
            company: formData.company,
            project_title: formData.projectTitle,
            website_type: formData.websiteType === "Other" ? formData.websiteTypeCustom || formData.websiteType : formData.websiteType,
            homepage_description: formData.homepageDescription,
            has_assets: formData.hasAssets,
            has_domain: formData.hasDomain,
            website_url: formData.websiteUrl,
            project_description: formData.projectDescription,
            market_positioning: formData.marketPositioning,
            vision: formData.vision,
            ideal_customer: formData.idealCustomer,
            tech_stack: formData.techStack,
            raw: formData,
          };

          await supabase
            .from("projects")
            .update({
              business_goal: formData.businessGoal || project.business_goal,
              project_type:
                formData.websiteType === "Other"
                  ? formData.websiteTypeCustom || project.project_type
                  : formData.websiteType || project.project_type,
              budget: getBudgetAmount(formData.budget) || project.budget,
              timeline_date: parseDeadlineToDate(formData.deadline) || project.timeline_date,
              intake,
            })
            .eq("id", project.id);
        } catch (e) {
          console.warn("Failed to seed project metadata:", e);
        }
      }

      try {
        await sendWelcomeEmailFn({
          data: {
            to: formData.email,
            subject: "Welcome to Zaytechy — your project portal is ready",
            body: `Hello {{name}},

Welcome to Zaytechy. Your project portal is now live, and our team is ready to move your build forward.

You can track progress, review quotes, and chat with your project team directly from the portal.

If you have any questions, reply to this email or contact support.

Best,
The Zaytechy team`,
            templateId: "welcome",
            name: `${formData.firstName} ${formData.lastName}`,
          },
        });
      } catch (sendError) {
        console.warn("Welcome email send failed:", sendError);
      }

      toast.success("Account created. Welcome aboard.");
      navigate({ to: "/kickoff" });
    } catch (err) {
      reportAuthError("Signup failed", err);
    } finally {
      setLoading(false);
    }
  };

  const renderInputField = (question: typeof QUESTIONS[0]) => {
    const value = formData[question.field as keyof FormData];
    const error = errors[question.field];
    const placeholder = FIELD_PLACEHOLDERS[question.field] ?? "Enter your response...";

    switch (question.field) {
      case "country":
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            className="h-11 w-full px-3 py-2 rounded-lg bg-slate-900 text-white border border-slate-700 hover:border-slate-600 focus:border-cyan-400 focus:outline-none transition-colors"
          >
            <option value="">Select a country</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        );

      case "websiteType":
        return (
          <div className="space-y-2">
            {["SaaS Platform", "Mobile App", "AI-Powered System", "Sales/Marketing Automation", "Corporate Dashboard", "Other"].map((type, index) => (
              <label
                key={type}
                className={`block p-4 rounded-3xl border cursor-pointer transition-all ${
                  value === type
                    ? "bg-cyan-500/15 border-cyan-400 shadow-sm"
                    : "bg-slate-900/50 border-slate-700 hover:border-cyan-400/50"
                } ${index === 0 ? "ring-2 ring-cyan-500/20" : ""}`}
              >
                <input
                  type="radio"
                  name="websiteType"
                  value={type}
                  checked={value === type}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="mr-2"
                />
                <span className="font-semibold text-foreground">{type}</span>
                {index === 0 && (
                  <span className="ml-3 inline-flex rounded-full bg-cyan-500/10 px-2 py-1 text-xs font-medium text-cyan-400">
                    Recommended
                  </span>
                )}
                <p className="mt-2 text-sm text-muted-foreground">
                  {type === "SaaS Platform"
                    ? "Recurring revenue, subscription management, enterprise features."
                    : type === "Mobile App"
                    ? "iOS, Android, native performance, app store distribution."
                    : type === "AI-Powered System"
                    ? "ML models, predictive analytics, intelligent automation."
                    : type === "Sales/Marketing Automation"
                    ? "Pipeline automation, lead scoring, conversion optimization."
                    : type === "Corporate Dashboard"
                    ? "Internal tools, admin panels, business intelligence."
                    : type === "Other"
                    ? "Describe your custom product or platform."
                    : ""}
                </p>
              </label>
            ))}
            {value === "Other" && (
              <div className="mt-4">
                <Input
                  type="text"
                  value={formData.websiteTypeCustom}
                  onChange={(e) => handleInputChangeByField(e.target.value, "websiteTypeCustom")}
                  placeholder={FIELD_PLACEHOLDERS.websiteTypeCustom}
                  className="h-11"
                />
                <p className="mt-2 text-sm text-muted-foreground">
                  Describe your custom product or platform (e.g. Law firm website, watch marketplace, membership hub).
                </p>
              </div>
            )}
          </div>
        );

      case "budget":
        return (
          <div className="space-y-2">
            {BUDGET_OPTIONS.map((option) => (
              <label
                key={option.label}
                className={`block p-3 rounded-lg border cursor-pointer transition-all ${
                  value === option.label
                    ? "bg-cyan-400/20 border-cyan-400"
                    : "bg-slate-900/50 border-slate-700 hover:border-cyan-400/50"
                }`}
              >
                <input
                  type="radio"
                  name="budget"
                  value={option.label}
                  checked={value === option.label}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="mr-2"
                />
                {option.label}
              </label>
            ))}
          </div>
        );

      case "hasDomain":
      case "hasAssets":
        return (
          <div className="space-y-2">
            {["Yes", "No"].map((option) => (
              <label
                key={option}
                className={`block p-3 rounded-lg border cursor-pointer transition-all ${
                  value === option
                    ? "bg-cyan-400/20 border-cyan-400"
                    : "bg-slate-900/50 border-slate-700 hover:border-cyan-400/50"
                }`}
              >
                <input
                  type="radio"
                  name={question.field}
                  value={option}
                  checked={value === option}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="mr-2"
                />
                {option}
              </label>
            ))}
          </div>
        );

      case "deadline":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-3">
                Select Your Exact Launch Date
              </label>
              <input
                type="date"
                value={value && !["24-hour expedite"].includes(value) ? value : ""}
                onChange={(e) => {
                  if (e.target.value) {
                    handleInputChange(e.target.value);
                  }
                }}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-4 py-2 rounded-lg bg-slate-900/50 border border-slate-700 text-foreground focus:border-cyan-400 focus:outline-none transition-colors"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Choose the date by which you want to launch.
              </p>
            </div>

            <div className="border-t border-slate-700 pt-4">
              <label className="text-sm font-medium text-foreground mb-3 block">
                Or Choose Quick Option
              </label>
              <label
                className={`block p-3 rounded-lg border cursor-pointer transition-all ${
                  value === "24-hour expedite"
                    ? "bg-red-500/20 border-red-400"
                    : "bg-slate-900/50 border-slate-700 hover:border-red-400/50"
                }`}
              >
                <input
                  type="radio"
                  name="deadline"
                  value="24-hour expedite"
                  checked={value === "24-hour expedite"}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="mr-2"
                />
                <span className="font-semibold text-red-400">⚡ 24-hour Expedite</span>
                <p className="mt-1 text-xs text-muted-foreground">
                  Rush delivery in 24 hours. Premium pricing applies.
                </p>
              </label>
            </div>
          </div>
        );

      case "businessGoal":
        return (
          <div className="space-y-2">
            {["Increase Sales", "Brand Awareness", "Launch Product", "Other", "I don't know"].map((option) => (
              <label
                key={option}
                className={`block p-3 rounded-lg border cursor-pointer transition-all ${
                  value === option
                    ? "bg-cyan-400/20 border-cyan-400"
                    : "bg-slate-900/50 border-slate-700 hover:border-cyan-400/50"
                }`}
              >
                <input
                  type="radio"
                  name="businessGoal"
                  value={option}
                  checked={value === option}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="mr-2"
                />
                {option}
              </label>
            ))}
            {formData.businessGoal === "Other" && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Tell us your custom business goal for the next quarter.
                </label>
                <textarea
                  value={formData.businessGoalCustom}
                  onChange={(e) => handleInputChangeByField(e.target.value, "businessGoalCustom")}
                  placeholder={FIELD_PLACEHOLDERS.businessGoalCustom}
                  className="w-full min-h-[120px] rounded-lg bg-transparent border border-slate-700 px-3 py-2 text-foreground focus:border-cyan-400 focus:outline-none transition-colors resize-none"
                />
              </div>
            )}
          </div>
        );
      case "homepageDescription":
      case "projectDescription":
      case "marketPositioning":
      case "vision":
      case "idealCustomer":
        return (
          <textarea
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={placeholder}
            className="h-24 w-full px-3 py-2 rounded-lg bg-transparent border-b-2 border-slate-700 focus:border-cyan-400 focus:outline-none transition-colors resize-none"
          />
        );

      case "password":
      case "confirmPassword":
        return (
          <Input
            type="password"
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={placeholder}
            className="h-11"
          />
        );

      case "email":
        return (
          <Input
            type="email"
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={placeholder}
            className="h-11"
            autoComplete="email"
          />
        );

      case "phone":
        return (
          <Input
            type="tel"
            value={value}
            onChange={(e) => {
              // Only allow digits and + symbol
              const numericValue = e.target.value.replace(/[^\d+\s\-()]/g, "");
              handleInputChange(numericValue);
            }}
            placeholder={placeholder}
            className="h-11"
            inputMode="numeric"
          />
        );

      case "websiteUrl": {
        const hasWebsiteUrl = value.trim().length > 0;

        return (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "I have a website", value: "has" },
                { label: "None", value: "none" },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`block p-3 rounded-lg border cursor-pointer transition-all ${
                    (option.value === "has" ? hasWebsiteUrl : !hasWebsiteUrl)
                      ? "bg-cyan-400/20 border-cyan-400"
                      : "bg-slate-900/50 border-slate-700 hover:border-cyan-400/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="websiteUrlOption"
                    value={option.value}
                    checked={option.value === "has" ? hasWebsiteUrl : !hasWebsiteUrl}
                    onChange={() => {
                      if (option.value === "none") {
                        handleInputChange("");
                      }
                    }}
                    className="mr-2"
                  />
                  {option.label}
                </label>
              ))}
            </div>
            <Input
              type="url"
              value={value}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={FIELD_PLACEHOLDERS.websiteUrl}
              className="h-11"
              disabled={!hasWebsiteUrl}
            />
            {!hasWebsiteUrl && (
              <p className="text-sm text-muted-foreground">
                Select "I have a website" to paste your current URL, or choose "None" if you don’t have one yet.
              </p>
            )}
          </div>
        );
      }

      default:
        return (
          <Input
            type="text"
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Enter your response..."
            className="h-11"
          />
        );
    }
  };

  const question = QUESTIONS[currentStep];
  const prediction = useMemo(
    () => getPrediction(question?.field, formData[question?.field as keyof FormData], formData),
    [question?.field, formData]
  );
  const preview = useMemo(() => getLivePreview(formData), [formData]);

  if (!isSignup) {
    return (
      <div className="min-h-screen grid lg:grid-cols-2">
        {/* Left brand panel */}
        <div className="hidden lg:flex relative flex-col justify-between p-12 border-r border-border/60 bg-surface/40 overflow-hidden">
          <div
            className="absolute inset-0 opacity-60"
            style={{ background: "var(--gradient-hero)" }}
            aria-hidden
          />
          <Link to="/" className="relative flex items-center gap-2 w-fit">
            <div className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" />
            <span className="font-display font-semibold tracking-tight">Zaytechy</span>
          </Link>
          <div className="relative">
            <blockquote className="font-display text-3xl font-semibold leading-tight max-w-md">
              "Zaytechy shipped our app in eight weeks. It still feels like the
              best decision we made all year."
            </blockquote>
            <p className="mt-6 text-sm text-muted-foreground font-mono">
              — Maren Holt, VP Product at Ledgerly
            </p>
          </div>
          <p className="relative font-mono text-xs text-muted-foreground">
            © {new Date().getFullYear()} Zaytechy
          </p>
        </div>

        {/* Right form */}
        <div className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-4" /> Back to site
            </Link>

            <h1 className="mt-8 font-display text-3xl md:text-4xl font-semibold tracking-tight">
              Welcome back
            </h1>
            <p className="mt-2 text-muted-foreground">
              Sign in to continue to your dashboard.
            </p>

            <Button
              type="button"
              variant="outline"
              className="mt-8 w-full h-11 bg-transparent"
              onClick={handleGoogle}
              disabled={signinLoading}
            >
              <GoogleIcon /> Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              or
              <div className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={handleSigninSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={signinEmail}
                  onChange={(e) => setSigninEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={signinPassword}
                  onChange={(e) => setSigninPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11"
                />
              </div>
              <Button
                type="submit"
                className="w-full h-11 text-base"
                disabled={signinLoading}
              >
                {signinLoading && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}{" "}
                Sign in
              </Button>
            </form>

            <p className="mt-6 text-sm text-muted-foreground text-center">
              New here?{" "}
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="text-foreground font-medium hover:text-primary transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Signup form
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="grid gap-10 lg:grid-cols-[1.45fr_0.95fr] w-full max-w-6xl">
          <div className="w-full max-w-2xl max-h-screen overflow-y-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="size-4" /> Back to site
            </Link>

            <div className="bg-surface/40 backdrop-blur-xl border border-border/50 rounded-2xl p-8 sm:p-12 transition-all duration-300 hover:-translate-y-0.5">
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4 gap-4 flex-col sm:flex-row">
                  <div>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      {question?.group}
                    </p>
                    <p className="mt-2 text-sm text-foreground">Keep the momentum going — each answer shapes a smarter preview.</p>
                  </div>
                  <div className="rounded-3xl bg-background/95 px-4 py-3 text-xs uppercase tracking-[0.28em] text-primary border border-border">
                    Step {currentStep + 1} / {TOTAL_STEPS}
                  </div>
                </div>

                <div className="h-2 rounded-full bg-slate-900/50 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500"
                    style={{ width: `${((currentStep + 1) / TOTAL_STEPS) * 100}%` }}
                  />
                </div>
              </div>

              <div className="mb-10">
                <p className="text-xs uppercase tracking-[0.32em] text-primary">Get started</p>
                <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                  Let's get your web project moving.
                </h1>
                <p className="mt-4 text-sm text-muted-foreground max-w-2xl">
                  Answer a few quick questions so we can tailor the launch to your goals.
                </p>

                <div className="mt-8">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                    {question?.title}
                  </h2>
                  <p className="mt-3 text-sm text-muted-foreground max-w-2xl">
                    {question?.field && FIELD_HINTS[question.field]}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  {renderInputField(question!)}
                  {errors[question?.field!] ? (
                    <p className="text-sm text-red-400 animate-pulse">
                      {errors[question?.field!]}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {prediction}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-6 flex-col sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={handlePrevStep}
                    disabled={currentStep === 0}
                  >
                    Back
                  </Button>
                  {currentStep === TOTAL_STEPS - 1 ? (
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={loading}
                    >
                      {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                      Create Account
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="flex-1"
                      onClick={handleNextStep}
                      disabled={loading}
                    >
                      Next
                    </Button>
                  )}
                </div>
              </form>

              <p className="mt-8 text-sm text-muted-foreground text-center">
                Already have an account?{" "}
                <Link
                  to="/auth"
                  search={{ mode: "signin" }}
                  className="text-foreground font-medium hover:text-primary transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-border/70 bg-surface/95 p-8 shadow-lg">
              <p className="text-xs uppercase tracking-[0.32em] text-primary">Live Preview</p>
              <h3 className="mt-4 text-2xl font-semibold text-foreground">See your product take shape</h3>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">As you type, this preview updates with a smarter message and positioning for your project.</p>
              <div className="mt-6 rounded-3xl bg-background/95 p-5 border border-border/60">
                <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">Headline</p>
                <h4 className="mt-3 text-lg font-semibold text-foreground">{preview.headline}</h4>
                <ul className="mt-4 space-y-3 text-sm text-foreground">
                  {preview.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3">
                      <span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-3xl border border-border/70 bg-background/95 p-8 shadow-sm">
              <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Interactive cues</p>
              <div className="mt-5 grid gap-4">
                <div className="rounded-3xl bg-slate-900/5 p-4">
                  <p className="text-sm text-muted-foreground">Next prompt</p>
                  <p className="mt-2 text-base font-semibold text-foreground">{QUESTIONS[currentStep + 1]?.title ?? "You’re ready to submit!"}</p>
                </div>
                <div className="rounded-3xl bg-slate-900/5 p-4">
                  <p className="text-sm text-muted-foreground">Tip</p>
                  <p className="mt-2 text-base font-semibold text-foreground">{question?.field === "homepageDescription" ? "Use strong value props and a clear CTA." : "Keep answers short and specific for the best preview."}</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 size-4" viewBox="0 0 24 24" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.6 4.1-5.5 4.1-3.3 0-6-2.7-6-6.2s2.7-6.2 6-6.2c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.1 14.7 2 12 2 6.9 2 2.8 6.1 2.8 11.2S6.9 20.4 12 20.4c6.9 0 9.5-4.8 9.5-9.5 0-.7-.1-1.2-.2-1.7H12z"/>
    </svg>
  );
}

const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Cape Verde",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "East Timor",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hong Kong",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kosovo",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Palestine",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];
