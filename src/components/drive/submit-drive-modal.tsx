"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { Mail, Lock, User, AlertCircle, Globe, ShieldCheck } from "lucide-react";
import { CategorySelect } from "@/components/category/category-select";
import { ImageCropUpload } from "@/components/ui/image-crop-upload";
import { useDriveModal } from "./drive-modal-context";
import { validateSafeUrl, getDomainTrust, isUrlShortener } from "@/lib/security";
import { Category } from "@/lib/types";

export type EditableDrive = {
  id: string;
  title: string;
  description?: string | null;
  summary?: string | null;
  imageUrl?: string | null;
  mediaUrl?: string | null;
  category: Category;
  location?: string | null;
  endsAt?: Date | string | null;
};

export type EditableDriveFields = {
  title: string;
  description: string;
  summary: string;
  imageUrl: string;
  mediaUrl: string;
  category: Category;
  location: string;
  endsAt: string | null;
};

type SubmitDriveModalProps = {
  open: boolean;
  onClose: () => void;
  drive?: EditableDrive | null;
  onSaved?: (driveId: string, values: EditableDriveFields) => void;
};

type UnauthView = "login" | "signup";

export function SubmitDriveModal({ open, onClose, drive, onSaved }: SubmitDriveModalProps) {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const { openDriveModal } = useDriveModal();

  // Auth states for unauthenticated visitors
  const [unauthView, setUnauthView] = useState<UnauthView>("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authDisplayName, setAuthDisplayName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Drive form states
  const [form, setForm] = useState(() => ({
    title: drive?.title ?? "",
    description: drive?.description ?? "",
    summary: drive?.summary ?? "",
    imageUrl: drive?.imageUrl ?? "",
    mediaUrl: drive?.mediaUrl ?? "",
    category: drive?.category ?? Category.MONETARY,
    location: drive?.location ?? "",
    endsAt: drive?.endsAt ? new Date(drive.endsAt).toISOString() : "",
  }));
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveLoading, setDriveLoading] = useState(false);

  const resetAll = () => {
    setUnauthView("login");
    setAuthError(null);
    setDriveError(null);
    onClose();
  };

  const handleDriveChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleDriveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDriveError(null);

    // Client-side URL security check
    if (form.mediaUrl) {
      const urlCheck = validateSafeUrl(form.mediaUrl);
      if (!urlCheck.isValid) {
        setDriveError(urlCheck.error || "Please provide a valid, safe URL.");
        return;
      }
    }

    setDriveLoading(true);

    try {
      const values = {
        ...form,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      };
      const res = await fetch(drive ? `/api/drives/${drive.id}` : "/api/drives", {
        method: drive ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const data: {
          error?: string | { fieldErrors?: Record<string, string[]>; formErrors?: string[] };
        } = await res.json();
        const errMessage = typeof data.error === "string"
          ? data.error
          : data.error
            ? [
                ...Object.values(data.error.fieldErrors ?? {}).flat(),
                ...(data.error.formErrors ?? []),
              ].join(", ") || "Failed to submit drive"
            : "Failed to submit drive";
        setDriveError(errMessage || "An error occurred while submitting.");
        setDriveLoading(false);
        return;
      }

      setDriveLoading(false);
      if (drive) {
        onSaved?.(drive.id, values);
        resetAll();
        router.refresh();
        return;
      }

      const createdDrive = await res.json();
      resetAll();
      router.refresh();
      openDriveModal(createdDrive);
    } catch (error) {
      setDriveError(error instanceof Error ? error.message : "Failed to submit drive");
      setDriveLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to sign in");
      window.dispatchEvent(new Event("drivego-auth-change"));
      setAuthLoading(false);
      setAuthError(null);
      router.refresh();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Failed to sign in");
      setAuthLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          displayName: authDisplayName,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to create account");
      window.dispatchEvent(new Event("drivego-auth-change"));
      setAuthLoading(false);
      setAuthError(null);
      router.refresh();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Failed to create account");
      setAuthLoading(false);
    }
  };

  const handleBrowseDrives = () => {
    resetAll();
    router.push("/category/all");
  };

  // Determine modal title based on user state
  let modalTitle: ReactNode = "Submit a Drive";
  if (!user) {
    modalTitle =
      unauthView === "login" ? (
        <span className="text-primary">Sign In to Submit a Drive</span>
      ) : (
        <span className="text-primary">Create Account to Submit a Drive</span>
      );
  } else {
    modalTitle = (
      <span className="text-primary">
        {drive ? "Edit Your Donation Drive" : "Create a Donation Drive"}
      </span>
    );
  }

  return (
    <Modal
      open={open}
      onClose={resetAll}
      title={modalTitle}
      maxWidth={!user ? "max-w-md" : "max-w-2xl"}
    >
      {userLoading ? (
        <div className="py-12 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-3 text-sm text-gray-500">Checking authentication...</p>
        </div>
      ) : !user ? (
        /* ================= CLEAN, UNCLUTTERED AUTHENTICATION VIEW ================= */
        <div className="space-y-4">
          {/* Mode Switcher Pills */}
          <div className="flex rounded-[45px] bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => {
                setUnauthView("login");
                setAuthError(null);
              }}
              className={`flex-1 rounded-[45px] py-2 text-xs font-semibold sm:text-sm transition-all ${
                unauthView === "login"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setUnauthView("signup");
                setAuthError(null);
              }}
              className={`flex-1 rounded-[45px] py-2 text-xs font-semibold sm:text-sm transition-all ${
                unauthView === "signup"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Create Account
            </button>
          </div>

          <p className="text-sm text-gray-600 leading-relaxed">
            Anyone can explore drives freely. To submit and organize your own campaign, please sign in or create an account.
          </p>

          {unauthView === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail size={17} className="absolute left-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-11"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock size={17} className="absolute left-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-11"
                    required
                  />
                </div>
              </div>

              {authError && (
                <div className="flex items-center gap-2 rounded-[24px] bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 border border-red-100">
                  <AlertCircle size={16} className="shrink-0 text-red-500" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 text-sm sm:text-base font-semibold rounded-[45px] shadow-xs hover:shadow-md transition-all"
                >
                  {authLoading ? "Signing in..." : "Sign In & Continue"}
                </Button>
              </div>

              <div className="pt-2 text-center text-xs text-gray-500 space-y-2">
                <p>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setUnauthView("signup");
                      setAuthError(null);
                    }}
                    className="font-semibold text-primary hover:underline"
                  >
                    Create one for free
                  </button>
                </p>
                <p>
                  <button
                    type="button"
                    onClick={handleBrowseDrives}
                    className="text-gray-400 hover:text-gray-700 hover:underline"
                  >
                    Or browse drives without an account
                  </button>
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3">
                  Organizer or Display Name
                </label>
                <div className="relative flex items-center">
                  <User size={17} className="absolute left-4 text-gray-400 pointer-events-none" />
                  <Input
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    placeholder="Your Name or Organization"
                    className="pl-11"
                    required
                    minLength={2}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail size={17} className="absolute left-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-11"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock size={17} className="absolute left-4 text-gray-400 pointer-events-none" />
                  <Input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="pl-11"
                    required
                    minLength={10}
                  />
                </div>
              </div>

              {authError && (
                <div className="flex items-center gap-2 rounded-[24px] bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 border border-red-100">
                  <AlertCircle size={16} className="shrink-0 text-red-500" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 text-sm sm:text-base font-semibold rounded-[45px] shadow-xs hover:shadow-md transition-all"
                >
                  {authLoading ? "Creating account..." : "Create Account & Continue"}
                </Button>
              </div>

              <div className="pt-2 text-center text-xs text-gray-500 space-y-2">
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setUnauthView("login");
                      setAuthError(null);
                    }}
                    className="font-semibold text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </p>
                <p>
                  <button
                    type="button"
                    onClick={handleBrowseDrives}
                    className="text-gray-400 hover:text-gray-700 hover:underline"
                  >
                    Or browse drives without an account
                  </button>
                </p>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* ================= AUTHENTICATED DRIVE SUBMISSION FORM ================= */
        <div>
          <form onSubmit={handleDriveSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                Campaign Title *
              </label>
              <Input
                name="title"
                value={form.title}
                onChange={handleDriveChange}
                required
                minLength={3}
                maxLength={120}
                placeholder="e.g., Typhoon Relief Drive for Northern Samar"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                  Category *
                </label>
                <CategorySelect
                  value={form.category}
                  onChange={(value) => {
                    const category = Object.values(Category).find((item) => item === value);
                    if (category) setForm((prev) => ({ ...prev, category }));
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                  Location
                </label>
                <Input
                  name="location"
                  value={form.location}
                  onChange={handleDriveChange}
                  placeholder="e.g., Cebu City or Nationwide"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                Short Summary
              </label>
              <Input
                name="summary"
                value={form.summary}
                onChange={handleDriveChange}
                maxLength={300}
                placeholder="Brief one-line summary displayed on search cards"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                Description *
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleDriveChange}
                required
                minLength={20}
                maxLength={2000}
                rows={4}
                placeholder="Detailed information about the cause, beneficiaries, items needed, and instructions for donors..."
                className="w-full rounded-[28px] border border-gray-200 bg-white px-5 py-3.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <ImageCropUpload
                value={form.imageUrl}
                onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
                label="Campaign Banner Image"
                helperText="Upload and crop a photo from your computer/phone, or switch to paste an image URL."
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 pl-3 mb-1.5">
                Original Source / Verification URL
              </label>
              <Input
                type="url"
                name="mediaUrl"
                value={form.mediaUrl}
                onChange={handleDriveChange}
                placeholder="https://facebook.com/... or official link"
              />
              {form.mediaUrl && (
                <div className="mt-1.5 pl-3">
                  {isUrlShortener(form.mediaUrl) ? (
                    <p className="text-xs text-red-600 font-semibold flex items-center gap-1">
                      <AlertCircle size={13} className="shrink-0" />
                      <span>URL shorteners (like bit.ly/tinyurl) are prohibited. Please paste the direct official link.</span>
                    </p>
                  ) : (() => {
                    const trust = getDomainTrust(form.mediaUrl);
                    return trust.isTrusted ? (
                      <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                        <ShieldCheck size={13} className="shrink-0" />
                        <span>Trusted platform recognized ({trust.domain})</span>
                      </p>
                    ) : trust.domain ? (
                      <p className="text-xs text-gray-500">
                        External domain: <strong className="text-gray-700">{trust.domain}</strong>
                      </p>
                    ) : null;
                  })()}
                </div>
              )}
            </div>

            {driveError && (
              <div className="flex items-center gap-2 rounded-[24px] bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 border border-red-100">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{driveError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-50/80 border border-blue-100/80 rounded-full px-3.5 py-1.5 w-fit">
                <Globe size={14} className="text-primary shrink-0" />
                <span className="font-medium">Open for anyone in the community to discover</span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button type="button" variant="outline" onClick={resetAll} disabled={driveLoading} className="rounded-[45px] px-6 py-2.5">
                  Cancel
                </Button>
                <Button type="submit" disabled={driveLoading} className="rounded-[45px] px-6 py-2.5">
                  {driveLoading
                    ? drive
                      ? "Saving Changes..."
                      : "Publishing Drive..."
                    : drive
                      ? "Save Changes"
                      : "Publish Drive"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}
