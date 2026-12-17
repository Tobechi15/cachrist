"use client";

import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "@/lib/actions/auth";
import { Icon } from "@/components/Icon";
import { SiteLogo } from "@/components/site/SiteLogo";

const initialState: LoginState = {};

export function LoginForm({
  showHint,
  defaultEmail = "",
  defaultPassword = "",
}: {
  showHint: boolean;
  defaultEmail?: string;
  defaultPassword?: string;
}) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-page">
      <aside className="login-aside">
        <div className="flex items-center gap-12">
          <span className="brand-mark">
            <SiteLogo className="w-full h-full" />
          </span>
          <span className="brand-text">
            <strong>C.A CHRIST NIG. LIMITED</strong>
            <span>Marine, Oil &amp; Gas Industrial Supplies</span>
          </span>
        </div>

        <div className="login-aside-body">
          <span className="eyebrow">Admin Portal</span>
          <h1>Run your catalogue and enquiries from one place.</h1>
          <p>
            Update product prices, add new stock, manage categories and keep customer quotation requests moving —
            without touching a line of code.
          </p>
          <div className="login-points">
            <div className="login-point">
              <Icon name="inventory_2" />
              <span>Manage products, fixed Naira prices and Request Price items.</span>
            </div>
            <div className="login-point">
              <Icon name="request_quote" />
              <span>Track WhatsApp enquiries, quotations and follow-ups.</span>
            </div>
            <div className="login-point">
              <Icon name="edit_note" />
              <span>Manage products, categories, media and enquiries in one place.</span>
            </div>
          </div>
        </div>

        <div className="login-aside-foot">© {new Date().getFullYear()} C.A CHRIST NIG. LIMITED · Port Harcourt, Rivers State</div>
      </aside>

      <main className="login-main">
        <div className="login-card">
          <div className="login-mobile-brand">
            <span className="brand-mark light">
              <SiteLogo className="w-full h-full" />
            </span>
            <strong style={{ fontFamily: "var(--font-head)", color: "var(--navy)", fontSize: 14 }}>C.A CHRIST NIG. LIMITED</strong>
          </div>
          <h2>Welcome back</h2>
          <p>Sign in with your administrator account to continue.</p>

          <form action={formAction}>
            <div className="login-fields">
              <label className="field">
                <span className="field-label">Email address</span>
                <input
                  className="input"
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  placeholder="admin@cachrist.ng"
                  defaultValue={defaultEmail}
                />
              </label>
              <label className="field">
                <span className="field-label">Password</span>
                <span style={{ position: "relative", display: "block" }}>
                  <input
                    className="input"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    defaultValue={defaultPassword}
                    style={{ paddingRight: 42 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: 5,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 32,
                      height: 32,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: 0,
                      background: "transparent",
                      color: "var(--subtle)",
                      cursor: "pointer",
                      borderRadius: 5,
                    }}
                  >
                    <Icon name={showPassword ? "visibility_off" : "visibility"} />
                  </button>
                </span>
              </label>
            </div>

            {state.error ? (
              <div className="notice notice-danger login-error" role="alert">
                <Icon name="error" />
                <span>{state.error}</span>
              </div>
            ) : null}

            <button type="submit" className="btn btn-primary login-submit" disabled={pending}>
              {pending ? <span className="spinner" /> : <Icon name="login" />}
              {pending ? "Signing in…" : "Sign in to Admin Portal"}
            </button>
          </form>

          {showHint ? (
            <div className="login-hint">
              <strong>First run / development sign-in</strong>
              <br />
              Email: <code>{defaultEmail || "admin@cachrist.ng"}</code>
              <br />
              Password: <code>{defaultPassword || "the ADMIN_PASSWORD value in .env.local"}</code>
              <br />
              The account is created from <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> when the database is first seeded.
            </div>
          ) : (
            <div className="login-hint">Use the administrator credentials configured for this deployment.</div>
          )}
        </div>
      </main>
    </div>
  );
}
