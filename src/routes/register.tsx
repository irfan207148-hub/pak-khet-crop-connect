import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { useT } from "@/lib/i18n";
import { resetDemo, setCurrentUser, uid, useCurrentUser, useStore, act } from "@/lib/store";
import { PHONE_RE, type Role } from "@/lib/rules";

export const Route = createFileRoute("/register")({
  validateSearch: z.object({ role: z.enum(["farmer", "buyer"]).optional() }),
  head: () => ({
    meta: [
      { title: "Register as farmer or buyer – CropConnect Pakistan" },
      { name: "description", content: "Create a free farmer or buyer account on CropConnect Pakistan." },
      { property: "og:title", content: "Join CropConnect Pakistan" },
      { property: "og:description", content: "Register as a farmer or buyer in under a minute." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Register,
});

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(PHONE_RE),
  district: z.string().trim().min(2).max(50),
  extra: z.string().trim().max(80),
});

function Register() {
  const { t } = useT();
  const s = useStore();
  const user = useCurrentUser();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>(search.role ?? "farmer");
  const [form, setForm] = useState({ name: "", phone: "", district: "", extra: "" });
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) { setErr(r.error.issues.some((i) => i.path[0] === "phone") ? t("errPhone") : t("errRequired")); return; }
    const id = uid();
    act((st) => ({
      ...st,
      currentUserId: id,
      users: [...st.users, { id, role, name: r.data.name, phone: r.data.phone, district: r.data.district, ...(role === "farmer" ? { village: r.data.extra } : { business: r.data.extra }) }],
    }));
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      {user && (
        <div className="surface space-y-3 p-5">
          <p>{t("signedInAs")} <b>{user.name}</b> ({t(user.role)})</p>
          <button className="btn btn-outline w-full" onClick={() => setCurrentUser(null)}>{t("logout")}</button>
        </div>
      )}
      <form onSubmit={submit} className="surface space-y-4 p-5">
        <h1 className="text-2xl font-bold">{t("registerTitle")}</h1>
        <div className="grid grid-cols-2 gap-2">
          {(["farmer", "buyer"] as const).map((r) => (
            <button type="button" key={r} onClick={() => setRole(r)} className={`btn text-lg ${role === r ? "btn-primary" : "btn-outline"}`}>
              {r === "farmer" ? "🧑‍🌾" : "🏪"} {t(r)}
            </button>
          ))}
        </div>
        <input className="field" placeholder={t("name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="field" type="tel" inputMode="numeric" placeholder={`${t("phone")} – 03001234567`} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input className="field" placeholder={t("location")} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
        <input className="field" placeholder={role === "farmer" ? t("village") : t("business")} value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} />
        {err && <p className="font-semibold text-destructive">{err}</p>}
        <button className="btn btn-primary w-full text-lg">{t("create")}</button>
      </form>
      <div className="surface space-y-3 p-5">
        <h2 className="text-lg font-bold">{t("demoAccounts")}</h2>
        {s.users.filter((u) => u.isDemo).map((u) => (
          <button key={u.id} className="btn btn-outline w-full justify-between" onClick={() => { setCurrentUser(u.id); navigate({ to: "/dashboard" }); }}>
            <span>{u.name}</span><span className="text-sm">{t(u.role)}</span>
          </button>
        ))}
        <button className="btn btn-danger w-full" onClick={resetDemo}>{t("resetDemo")}</button>
      </div>
    </div>
  );
}
