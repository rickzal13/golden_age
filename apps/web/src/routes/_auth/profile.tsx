import type { NotificationSettings } from "@golden-age/shared";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Modal } from "../../components/ui/Modal";
import { changePasswordApi, updateProfileApi } from "../../features/auth/api";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { useAuthStore } from "../../features/auth/store";
import { getChildrenApi } from "../../features/children/api";
import {
  connectTelegramApi,
  disconnectTelegramApi,
  getNotificationSettingsApi,
  updateNotificationPrefsApi,
} from "../../features/notifications/api";

export default function ProfilePage() {
  const { user } = useAuth();
  const { setAuth, accessToken } = useAuthStore();
  const navigate = useNavigate();

  // Profile overview
  const [editingName, setEditingName] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Password
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Summary
  const [childrenCount, setChildrenCount] = useState<number | null>(null);
  const [totalGrowthRecords] = useState<number | null>(null);

  // Notifications
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [connectingTelegram, setConnectingTelegram] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationError, setNotificationError] = useState("");

  useEffect(() => {
    getChildrenApi()
      .then((res) => setChildrenCount(res.data.length))
      .catch(() => {});
    getNotificationSettingsApi()
      .then(setSettings)
      .catch(() => {});
    // Growth summary will be fetched when API supports batch summary
  }, []);

  const handleTogglePref = async (key: "vaccineReminders" | "followUpReminders") => {
    if (!settings) return;
    setSavingPrefs(true);
    setNotificationError("");
    try {
      const next = await updateNotificationPrefsApi({ [key]: !settings.prefs[key] });
      setSettings(next);
    } catch {
      setNotificationError("Failed to update notification preferences");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleConnectTelegram = async () => {
    setConnectingTelegram(true);
    setNotificationError("");
    setNotificationMessage("");
    try {
      const next = await connectTelegramApi();
      setSettings(next);
    } catch {
      setNotificationError("Failed to start Telegram connection");
    } finally {
      setConnectingTelegram(false);
    }
  };

  const handleDisconnectTelegram = async (chatId: string) => {
    setConnectingTelegram(true);
    setNotificationError("");
    setNotificationMessage("");
    try {
      const next = await disconnectTelegramApi(chatId);
      setSettings(next);
    } catch {
      setNotificationError("Failed to disconnect Telegram");
    } finally {
      setConnectingTelegram(false);
    }
  };

  const [copied, setCopied] = useState(false);
  const handleCopyConnectLink = async () => {
    const url = settings?.telegram.connectUrl;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotificationError("Failed to copy link");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await updateProfileApi({ fullName });
      if (accessToken) setAuth(res.data, accessToken);
      setEditingName(false);
      setMessage("Profile updated");
    } catch {
      setError("Failed to update profile");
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
    setPasswordMessage("");
    setChangingPassword(true);
    try {
      await changePasswordApi(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);
      setPasswordMessage("Password changed");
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
    <div className="mx-auto max-w-2xl px-6 py-8 space-y-6">
      {(message || passwordMessage) && (
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
          {message || passwordMessage}
        </div>
      )}
      {(error || passwordError) && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          {error || passwordError}
        </div>
      )}

      {/* Profile Overview */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xl font-semibold text-teal-700">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-gray-900">{user.fullName}</h1>
            <p className="text-sm text-gray-500">{user.email}</p>
            <p className="mt-0.5 text-xs text-gray-400 capitalize">{user.role.replace("_", " ")}</p>
          </div>
        </div>
        {memberSince && <p className="mt-4 text-xs text-gray-400">Member since {memberSince}</p>}
      </div>

      {/* Account Summary */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">Account Summary</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-gray-400">Children</p>
            <p className="mt-0.5 text-lg font-semibold text-gray-900">{childrenCount ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Growth Records</p>
            <p className="mt-0.5 text-lg font-semibold text-gray-900">
              {totalGrowthRecords ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Last Login</p>
            <p className="mt-0.5 text-xs font-medium text-gray-600">Today</p>
          </div>
        </div>
      </div>

      {/* Account Information */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Account Information</h2>
          {!editingName && (
            <button
              type="button"
              onClick={() => {
                setEditingName(true);
                setFullName(user.fullName);
              }}
              className="text-xs font-medium text-teal-600 hover:text-teal-700"
            >
              Edit
            </button>
          )}
        </div>

        {editingName ? (
          <Modal title="Edit profile" busy={saving} onClose={() => setEditingName(false)}>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <form onSubmit={handleUpdateProfile} className="mt-4 space-y-3">
              <div>
                <label htmlFor="pf-name" className="block text-xs font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  id="pf-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving || fullName === user.fullName}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>
        ) : (
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Full Name</span>
              <span className="font-medium text-gray-700">{user.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Email</span>
              <span className="font-medium text-gray-700">{user.email}</span>
            </div>
            {user.phone ? (
              <div className="flex justify-between">
                <span className="text-gray-400">Phone</span>
                <span className="font-medium text-gray-700">{user.phone}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-gray-400">Country</span>
              <span className="font-medium text-gray-700">{user.countryCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Language</span>
              <span className="font-medium text-gray-700">
                {user.languagePreference === "en" ? "English" : "Bahasa Indonesia"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Security */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Security</h2>
          {!showPasswordSection && (
            <button
              type="button"
              onClick={() => setShowPasswordSection(true)}
              className="text-xs font-medium text-teal-600 hover:text-teal-700"
            >
              Change Password
            </button>
          )}
        </div>

        {showPasswordSection && (
          <Modal
            title="Change password"
            busy={changingPassword}
            onClose={() => {
              setShowPasswordSection(false);
              setCurrentPassword("");
              setNewPassword("");
              setConfirmPassword("");
            }}
          >
            {passwordMessage && (
              <output className="text-sm text-teal-700">{passwordMessage}</output>
            )}
            {passwordError && (
              <p role="alert" className="text-sm text-red-600">
                {passwordError}
              </p>
            )}
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              <div className="relative">
                <label htmlFor="pf-current" className="block text-xs font-medium text-gray-700">
                  Current Password
                </label>
                <input
                  id="pf-current"
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2 top-7 text-xs text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showCurrent ? "Hide" : "Show"}
                </button>
              </div>
              <div className="relative">
                <label htmlFor="pf-new" className="block text-xs font-medium text-gray-700">
                  New Password
                </label>
                <input
                  id="pf-new"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-2 top-7 text-xs text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showNew ? "Hide" : "Show"}
                </button>
              </div>
              <div className="relative">
                <label htmlFor="pf-confirm" className="block text-xs font-medium text-gray-700">
                  Confirm New Password
                </label>
                <input
                  id="pf-confirm"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-2 top-7 text-xs text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={
                    changingPassword || !currentPassword || !newPassword || !confirmPassword
                  }
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {changingPassword ? "Changing..." : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordSection(false);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>

      {/* Notifications */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">Notifications</h2>

        <div className="mt-3 space-y-3">
          {settings?.telegram.bindings.map((b) => (
            <div key={b.chatId} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">
                  {b.username ? `@${b.username}` : "Telegram"}
                </p>
                <p className="text-xs text-gray-400">Connected</p>
              </div>
              <button
                type="button"
                onClick={() => handleDisconnectTelegram(b.chatId)}
                disabled={connectingTelegram}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Disconnect
              </button>
            </div>
          ))}

          {settings?.telegram.connectUrl ? (
            <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-3">
              <p className="text-xs text-gray-500">
                Open this link in Telegram and press Start to finish connecting:
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-teal-700">
                  {settings.telegram.connectUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyConnectLink}
                  className="shrink-0 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleConnectTelegram}
            disabled={connectingTelegram}
            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {connectingTelegram
              ? "Connecting..."
              : settings?.telegram.bindings.length
                ? "Connect another Telegram"
                : "Connect Telegram"}
          </button>

          {notificationMessage && <p className="text-xs text-teal-700">{notificationMessage}</p>}
          {notificationError && <p className="text-xs text-red-600">{notificationError}</p>}
        </div>

        <div className="mt-4 space-y-3 border-t border-gray-100 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Vaccination Reminders</p>
              <p className="text-xs text-gray-300">Upcoming and missed vaccine doses</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings?.prefs.vaccineReminders ?? false}
              disabled={savingPrefs || !settings}
              onClick={() => handleTogglePref("vaccineReminders")}
              className={`relative h-5 w-9 rounded-full transition-colors disabled:opacity-50 ${
                settings?.prefs.vaccineReminders ? "bg-teal-600" : "bg-gray-200"
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  settings?.prefs.vaccineReminders ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Follow-up Reminders</p>
              <p className="text-xs text-gray-300">Medical follow-up visit dates</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings?.prefs.followUpReminders ?? false}
              disabled={savingPrefs || !settings}
              onClick={() => handleTogglePref("followUpReminders")}
              className={`relative h-5 w-9 rounded-full transition-colors disabled:opacity-50 ${
                settings?.prefs.followUpReminders ? "bg-teal-600" : "bg-gray-200"
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  settings?.prefs.followUpReminders ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Support */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">Support</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {[
            { label: "Help Center", href: "#" },
            { label: "Contact Support", href: "#" },
            { label: "Privacy Policy", href: "#" },
            { label: "Terms of Service", href: "#" },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="rounded-lg border border-gray-100 px-3 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Sign Out */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <button
          type="button"
          onClick={() => {
            useAuthStore.getState().clearAuth();
            navigate("/");
          }}
          className="w-full rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
