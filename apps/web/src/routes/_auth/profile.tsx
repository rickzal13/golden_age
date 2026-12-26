import {
  AI_FEATURE_LABELS,
  AI_STATUS_LABELS,
  type AiFeature,
  type MyAiAccessResponse,
  type NotificationSettings,
  aiFeatures,
} from "@golden-age/shared";
import { Bell, Copy, Eye, EyeOff, KeyRound, LogOut, Pencil, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { LanguageToggle } from "../../components/ui/LanguageToggle";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { getMyAiAccessApi, requestAiAccessApi } from "../../features/ai-access/api";
import { statusBadgeVariant } from "../../features/ai-access/components/AiAccessGate";
import { changePasswordApi, updateProfileApi } from "../../features/auth/api";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { useAuthStore } from "../../features/auth/store";
import { getChildrenApi } from "../../features/children/api";
import { FamilySection } from "../../features/family/components/FamilySection";
import {
  connectTelegramApi,
  disconnectTelegramApi,
  getNotificationSettingsApi,
  updateNotificationPrefsApi,
} from "../../features/notifications/api";

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { user } = useAuth();
  const { setAuth, accessToken } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [editingName, setEditingName] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [childrenCount, setChildrenCount] = useState<number | null>(null);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [connectingTelegram, setConnectingTelegram] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [copied, setCopied] = useState(false);

  const [aiAccess, setAiAccess] = useState<MyAiAccessResponse | null>(null);
  const [aiNote, setAiNote] = useState<Record<AiFeature, string>>({
    play_ai: "",
    telegram_ai: "",
  });
  const [requestingAi, setRequestingAi] = useState<AiFeature | null>(null);

  useEffect(() => {
    getChildrenApi()
      .then((res) => setChildrenCount(res.data.length))
      .catch(() => {});
    getNotificationSettingsApi()
      .then(setSettings)
      .catch(() => {});
    getMyAiAccessApi()
      .then((res) => setAiAccess(res.data))
      .catch(() => {});
  }, []);

  const handleRequestAi = async (feature: AiFeature) => {
    setRequestingAi(feature);
    try {
      const res = await requestAiAccessApi({
        feature,
        requestNote: aiNote[feature].trim() || undefined,
      });
      setAiAccess(res.data);
      setAiNote((prev) => ({ ...prev, [feature]: "" }));
      showToast(
        isId
          ? "Permintaan akses AI dikirim ke Super Admin."
          : "AI access request sent to Super Admin.",
        "success",
      );
    } catch {
      showToast(
        isId ? "Gagal mengirim permintaan akses AI." : "Failed to send AI access request.",
        "error",
      );
    } finally {
      setRequestingAi(null);
    }
  };

  const handleTogglePref = async (key: "vaccineReminders" | "followUpReminders") => {
    if (!settings) return;
    setSavingPrefs(true);
    setNotificationError("");
    try {
      const next = await updateNotificationPrefsApi({ [key]: !settings.prefs[key] });
      setSettings(next);
      showToast("Notification preference updated.", "success");
    } catch {
      setNotificationError("Failed to update notification preferences");
      showToast("Failed to update preferences.", "error");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleConnectTelegram = async () => {
    setConnectingTelegram(true);
    setNotificationError("");
    try {
      const next = await connectTelegramApi();
      setSettings(next);
    } catch {
      setNotificationError("Failed to start Telegram connection");
      showToast("Failed to start Telegram connection.", "error");
    } finally {
      setConnectingTelegram(false);
    }
  };

  const handleDisconnectTelegram = async (chatId: string) => {
    setConnectingTelegram(true);
    setNotificationError("");
    try {
      const next = await disconnectTelegramApi(chatId);
      setSettings(next);
      showToast("Telegram disconnected.", "success");
    } catch {
      setNotificationError("Failed to disconnect Telegram");
      showToast("Failed to disconnect Telegram.", "error");
    } finally {
      setConnectingTelegram(false);
    }
  };

  const handleCopyConnectLink = async () => {
    const url = settings?.telegram.connectUrl;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Link copied to clipboard.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotificationError("Failed to copy link");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await updateProfileApi({ fullName });
      if (accessToken) setAuth(res.data, accessToken);
      setEditingName(false);
      showToast("Profile updated.", "success");
    } catch {
      setError("Failed to update profile");
      showToast("Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }
    setPasswordError("");
    setChangingPassword(true);
    try {
      await changePasswordApi(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);
      showToast("Password changed successfully.", "success");
    } catch {
      setPasswordError("Failed to change password. Check your current password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long" })
    : null;
  const initials =
    user?.fullName
      ?.split(" ")
      .map((n) => n[0]?.toUpperCase())
      .slice(0, 2)
      .join("") || "?";

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Account &amp; Preferences
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("nav.profile")}
        </h1>
      </header>

      {/* Profile Overview */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-xl font-bold text-teal-800">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-16 w-16 object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold text-ink">{user.fullName}</h2>
            <p className="truncate text-sm text-ink-muted">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge variant="teal" className="capitalize">
                {user.role.replace("_", " ")}
              </Badge>
              {memberSince && (
                <span className="text-xs text-ink-subtle">Member since {memberSince}</span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <div className="rounded-xl bg-surface-warm p-3">
            <p className="text-xs font-medium text-ink-subtle">Children</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-ink">{childrenCount ?? "—"}</p>
          </div>
          <div className="rounded-xl bg-surface-warm p-3">
            <p className="text-xs font-medium text-ink-subtle">Country</p>
            <p className="mt-1 text-lg font-bold text-ink">{user.countryCode}</p>
          </div>
          <div className="col-span-2 rounded-xl bg-surface-warm p-3 sm:col-span-1">
            <p className="text-xs font-medium text-ink-subtle">Status</p>
            <p className="mt-1 text-sm font-semibold text-emerald-700">Active</p>
          </div>
        </div>
      </Card>

      {/* Account Information & Language */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Account Information</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingName(true);
              setFullName(user.fullName);
              setError("");
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        </div>

        <dl className="divide-y divide-line text-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-subtle">Full Name</dt>
            <dd className="font-medium text-ink">{user.fullName}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-ink-subtle">Email</dt>
            <dd className="font-medium text-ink">{user.email}</dd>
          </div>
          {user.phone && (
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ink-subtle">Phone</dt>
              <dd className="font-medium text-ink">{user.phone}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-subtle">Sign-in Method</dt>
            <dd className="flex flex-wrap gap-1.5">
              {user.connectedProviders?.includes("google") && (
                <Badge variant="success">Connected with Google</Badge>
              )}
              {user.hasPassword !== false && <Badge variant="neutral">Email &amp; Password</Badge>}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-subtle">{t("common.language")}</dt>
            <dd>
              <LanguageToggle />
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <KeyRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>Password &amp; Security</span>
          </div>
          {user.hasPassword === false ? (
            <span className="text-xs text-ink-subtle">Managed by Google Sign-In</span>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setShowPasswordSection(true)}>
              Change Password
            </Button>
          )}
        </div>
      </Card>

      {/* Notifications & Telegram */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink">Notifications &amp; Telegram</h2>
        </div>

        <div className="space-y-3">
          {settings?.telegram.bindings.map((b) => (
            <div
              key={b.chatId}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-warm p-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink">
                  {b.username ? `@${b.username}` : "Telegram"}
                </p>
                <p className="text-xs text-emerald-700">Connected</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDisconnectTelegram(b.chatId)}
                disabled={connectingTelegram}
              >
                Disconnect
              </Button>
            </div>
          ))}

          {settings?.telegram.connectUrl && (
            <div className="space-y-2 rounded-xl border border-teal-200/70 bg-teal-50/50 p-3">
              <p className="text-xs text-ink-muted">
                Open this link in Telegram and press Start to finish connecting:
              </p>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-teal-800">
                  {settings.telegram.connectUrl}
                </span>
                <Button size="sm" onClick={handleCopyConnectLink}>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
            </div>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={handleConnectTelegram}
            loading={connectingTelegram}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {settings?.telegram.bindings.length ? "Connect another Telegram" : "Connect Telegram"}
          </Button>

          {notificationError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {notificationError}
            </p>
          )}
        </div>

        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">Vaccination Reminders</p>
              <p className="text-xs text-ink-subtle">Upcoming and missed vaccine doses</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings?.prefs.vaccineReminders ?? false}
              disabled={savingPrefs || !settings}
              onClick={() => handleTogglePref("vaccineReminders")}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                settings?.prefs.vaccineReminders ? "bg-teal-600" : "bg-line-strong"
              }`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
                  settings?.prefs.vaccineReminders ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">Follow-up Reminders</p>
              <p className="text-xs text-ink-subtle">Medical follow-up visit dates</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings?.prefs.followUpReminders ?? false}
              disabled={savingPrefs || !settings}
              onClick={() => handleTogglePref("followUpReminders")}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                settings?.prefs.followUpReminders ? "bg-teal-600" : "bg-line-strong"
              }`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
                  settings?.prefs.followUpReminders ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Family Member Sharing */}
      <FamilySection />

      {/* AI Feature Access (Super Admin Approval) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">
              {isId ? "Akses Fitur AI" : "AI Feature Access"}
            </h2>
          </div>
          {aiAccess?.isSuperAdmin && (
            <Link
              to="/admin/ai-access"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isId ? "Buka Panel Admin AI" : "Open Admin AI Panel"}
            </Link>
          )}
        </div>

        <p className="text-xs text-ink-muted">
          {isId
            ? "Fitur berbasis AI memerlukan persetujuan Super Admin. Semua fitur pencatatan, bermain offline, dan perintah slash Telegram (/status, /weight, /play) tetap aktif."
            : "AI-powered features require Super Admin approval. Core tracking, offline play cards, and Telegram slash commands (/status, /weight, /play) stay active."}
        </p>

        <div className="space-y-3">
          {aiFeatures.map((feature) => {
            const state = aiAccess?.features[feature];
            const status = state?.status ?? "none";
            const label = AI_FEATURE_LABELS[feature];

            return (
              <div
                key={feature}
                className="space-y-2.5 rounded-xl bg-surface-warm p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {isId ? label.id : label.en}
                    </p>
                    <p className="text-xs text-ink-subtle">
                      {isId ? label.descId : label.descEn}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(status)}>
                    {isId ? AI_STATUS_LABELS[status].id : AI_STATUS_LABELS[status].en}
                  </Badge>
                </div>

                {state?.adminNote && (
                  <p className="text-xs font-medium text-teal-800">
                    {isId ? "Catatan admin: " : "Admin note: "}
                    {state.adminNote}
                  </p>
                )}

                {!aiAccess?.isSuperAdmin && status !== "approved" && status !== "pending" && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={aiNote[feature]}
                      onChange={(e) =>
                        setAiNote((prev) => ({ ...prev, [feature]: e.target.value }))
                      }
                      placeholder={
                        isId
                          ? "Catatan untuk admin (opsional)"
                          : "Optional note for admin"
                      }
                      className="flex-1 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-ink"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={requestingAi === feature}
                      onClick={() => handleRequestAi(feature)}
                    >
                      {isId ? "Minta Akses" : "Request Access"}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Sign Out */}
      <div className="flex justify-end">
        <Button
          variant="danger"
          onClick={() => {
            useAuthStore.getState().clearAuth();
            navigate("/");
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t("common.signOut")}
        </Button>
      </div>

      {/* Edit Profile Modal */}
      {editingName && (
        <Modal title="Edit profile" busy={saving} onClose={() => setEditingName(false)}>
          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <Input
              id="pf-name"
              label="Full Name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={() => setEditingName(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving} disabled={fullName === user.fullName}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Change Password Modal */}
      {showPasswordSection && (
        <Modal
          title="Change password"
          busy={changingPassword}
          onClose={() => {
            setShowPasswordSection(false);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordError("");
          }}
        >
          {passwordError && (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {passwordError}
            </p>
          )}
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="relative">
              <Input
                id="pf-current"
                label="Current Password"
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                aria-label={showCurrent ? "Hide current password" : "Show current password"}
                className="absolute right-3 top-9 text-ink-subtle hover:text-ink"
                tabIndex={-1}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="relative">
              <Input
                id="pf-new"
                label="New Password"
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                aria-label={showNew ? "Hide new password" : "Show new password"}
                className="absolute right-3 top-9 text-ink-subtle hover:text-ink"
                tabIndex={-1}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="relative">
              <Input
                id="pf-confirm"
                label="Confirm New Password"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-9 text-ink-subtle hover:text-ink"
                tabIndex={-1}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowPasswordSection(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={changingPassword}
                disabled={!currentPassword || !newPassword || !confirmPassword}
              >
                Update Password
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
