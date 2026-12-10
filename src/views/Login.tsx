"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Envelope, Lock, Eye, EyeSlash, ArrowRight } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { DJANGO_URL } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { rememberTemporaryPassword } from "@/lib/password";
import { homeFor } from "@/utils/routes";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import AuthScene, { authButton, authIcon, authInput, authLabel } from "@/components/AuthScene";

/** Site administrators sign in to Django Admin on the API server, not here. */
const SITE_ADMIN_URL = `${DJANGO_URL}/admin/`;

export default function Login() {
  const { login } = useAuth();
  const { push } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams?.get("from");
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [siteAdmin, setSiteAdmin] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (credentials: { email: string; password: string }) => {
    setError("");
    setSiteAdmin(false);
    const res = await login(credentials);
    if (!res.ok) {
      setSiteAdmin(res.code === "site_admin_account");
      return setError(res.error);
    }
    if (res.mustChangePassword) {
      // Logged in with the emailed temporary password: they choose their own before anything else.
      rememberTemporaryPassword(credentials.password);
      return router.replace("/set-password");
    }
    push("Welcome back.", "success");
    router.push(from || homeFor(res.role));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(form);
  };

  return (
    <AuthScene
      quote="Pick up where you left off — your learning streak and progress sync everywhere."
      footer="Continue your journey with Lop-rig"
    >
      <h1 className="font-display text-3xl md:text-4xl tracking-tight font-semibold text-ink-strong mb-2">Welcome back</h1>
      <p className="text-[0.95rem] text-ink-muted mb-8">Enter your credentials to continue your learning.</p>

      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className={authLabel}>Email</label>
          <div className="relative">
            <Envelope size={18} className={authIcon} />
            <input
              id="email" type="email" name="email" value={form.email} onChange={onChange}
              placeholder="you@example.com" required
              className={`${authInput} pl-12 pr-4`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className={authLabel}>Password</label>
          <div className="relative">
            <Lock size={18} className={authIcon} />
            <input
              id="password" type={showPw ? "text" : "password"} name="password" value={form.password} onChange={onChange}
              placeholder="Your password" required
              className={`${authInput} pl-12 pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-ink-muted hover:text-ink-strong transition-colors p-0"
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeSlash size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-soft text-red px-5 py-3.5 text-sm font-medium">
            {error}
            {siteAdmin && (
              <a href={SITE_ADMIN_URL} className="block mt-2 font-bold text-red underline underline-offset-2">
                Go to site administration →
              </a>
            )}
          </div>
        )}

        <button type="submit" className={`${authButton} mt-1`}>
          Log In <ArrowRight size={17} />
        </button>
      </form>

      <GoogleSignInButton
        from={from}
        placement="below"
       
        onError={(message, code) => {
          setSiteAdmin(code === "site_admin_account");
          setError(message);
        }}
      />

      <div className="flex items-center justify-between mt-6 text-sm">
        <Link href="/forgot-password" className="font-semibold text-gold-dark hover:text-gold no-underline">Forgot password?</Link>
        <Link href="/signup" className="font-semibold text-gold-dark hover:text-gold no-underline">Create account</Link>
      </div>
    </AuthScene>
  );
}
