"use client";
import { useState } from "react";
import { useI18n } from "../i18n";
export default function Login() {
  const { t } = useI18n();
  const [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (r.ok) return location.replace("/");
      setError(
        (await r.json().catch(() => null))?.error ?? t("Giriş yapılamadı."),
      );
    } catch {
      setError(t("Sunucuya ulaşılamadı."));
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit}>
      <label>
        {t("Parola")}
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button className="primary" disabled={busy}>
        {busy ? t("Giriliyor…") : t("Giriş yap")}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
