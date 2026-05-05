import { signIn } from "@/lib/auth";
import { ShieldCheck, GitBranch, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero */}
      <section className="text-center py-20 max-w-3xl">
        <div className="flex justify-center mb-6">
          <ShieldCheck className="h-16 w-16 text-violet-500" />
        </div>
        <h1 className="text-5xl font-bold tracking-tight mb-4">
          <span className="text-violet-500">Vibe</span>Guard
        </h1>
        <p className="text-xl text-gray-400 mb-8">
          Test coverage auditor for AI-generated codebases. Catch the gaps
          before they catch you.
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/dashboard" });
          }}
        >
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
          >
            <GitBranch className="h-5 w-5" />
            Sign in with GitHub
          </button>
        </form>
      </section>

      {/* Feature highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl pb-20">
        <FeatureCard
          icon={<ShieldCheck className="h-8 w-8 text-violet-500" />}
          title="Coverage Heatmap"
          description="Visual file-by-file coverage grid so you instantly see where tests are missing in AI-generated code."
        />
        <FeatureCard
          icon={<Zap className="h-8 w-8 text-yellow-400" />}
          title="Auto-Generate Tests"
          description="One click to generate test stubs for any under-covered file, powered by your backend AI engine."
        />
        <FeatureCard
          icon={<GitBranch className="h-8 w-8 text-green-400" />}
          title="CI Integration"
          description="Webhook endpoint for CI pipelines — get notified on Slack or email when coverage drops below threshold."
        />
      </section>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}
