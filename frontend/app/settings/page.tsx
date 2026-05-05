"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/lib/fetcher";
import { CopyButton } from "@/components/CopyButton";
import { Bell, Save, AlertCircle } from "lucide-react";

interface Settings {
  slackWebhookUrl?: string;
  notificationEmail?: string;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [slack, setSlack] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhook`
      : "/api/webhook";

  useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<Settings>("/api/settings", { method: "GET" }, session.accessToken)
      .then((s) => {
        setSlack(s.slackWebhookUrl ?? "");
        setEmail(s.notificationEmail ?? "");
      })
      .catch(() => {/* ignore — settings may not exist yet */});
  }, [session?.accessToken]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.accessToken) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await apiFetch(
        "/api/settings",
        {
          method: "PUT",
          body: JSON.stringify({
            slackWebhookUrl: slack || undefined,
            notificationEmail: email || undefined,
          }),
        },
        session.accessToken
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div className="flex items-center gap-3">
        <Bell className="h-6 w-6 text-violet-400" />
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      {/* Notification settings */}
      <form
        onSubmit={handleSave}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5"
      >
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
          Notifications
        </h2>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">
            Slack Webhook URL
          </label>
          <input
            type="url"
            placeholder="https://hooks.slack.com/services/..."
            value={slack}
            onChange={(e) => setSlack(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <p className="text-xs text-gray-500">
            Receive coverage drop alerts in Slack.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">
            Notification Email
          </label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-400 bg-red-950 border border-red-800 rounded-lg p-3 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save Settings"}
          </button>
          {saved && (
            <span className="text-green-400 text-sm">Settings saved!</span>
          )}
        </div>
      </form>

      {/* CI Webhook URL */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
          CI Integration
        </h2>
        <p className="text-sm text-gray-400">
          Point your CI pipeline to this webhook endpoint to trigger coverage
          analysis on every push.
        </p>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-violet-300 truncate">
            {webhookUrl}
          </code>
          <CopyButton text={webhookUrl} />
        </div>
        <p className="text-xs text-gray-500">
          Send a POST request with JSON payload:{" "}
          <code className="text-gray-400">
            {"{ owner, repo, commitSha }"}
          </code>
        </p>
      </div>
    </div>
  );
}
