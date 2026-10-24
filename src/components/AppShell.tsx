import { Link } from "@tanstack/react-router";
import { Home, Search, PlusCircle, LayoutDashboard, Truck, User } from "lucide-react";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { useCurrentUser } from "@/lib/store";

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useT();
  const user = useCurrentUser();
  const nav = [
    { to: "/", icon: Home, label: t("navHome") },
    { to: "/browse", icon: Search, label: t("navBrowse") },
    { to: "/sell", icon: PlusCircle, label: t("navSell") },
    { to: "/dashboard", icon: LayoutDashboard, label: t("navDashboard") },
    { to: "/transport", icon: Truck, label: t("navTransport") },
  ] as const;

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <div className="bg-accent px-4 py-2 text-center text-sm font-medium text-accent-foreground">{t("demoBanner")}</div>
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-primary">
            <span className="text-2xl">🌾</span>
            <span className="font-display">{t("appName")}</span>
          </Link>
          <nav className="ms-6 hidden gap-1 md:flex">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }}
                className="rounded-lg px-3 py-2 font-medium text-muted-foreground hover:bg-secondary"
                activeProps={{ className: "bg-secondary text-primary" }}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <button onClick={() => setLang(lang === "en" ? "ur" : "en")} className="btn btn-outline min-h-10 px-3 text-sm" aria-label="Change language">
              {lang === "en" ? "اردو" : "English"}
            </button>
            <Link to="/register" className="btn btn-primary min-h-10 px-3 text-sm">
              <User className="size-4" />
              <span className="hidden max-w-32 truncate sm:inline">{user ? user.name.replace(" (Demo)", "") : t("goRegister")}</span>
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card md:hidden">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }}
            className="flex flex-col items-center gap-1 py-2 text-xs font-medium text-muted-foreground"
            activeProps={{ className: "text-primary" }}>
            <n.icon className="size-6" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function NeedAccount() {
  const { t } = useT();
  return (
    <div className="surface mx-auto max-w-md p-6 text-center">
      <p className="mb-4 text-lg">{t("needAccount")}</p>
      <Link to="/register" className="btn btn-primary w-full">{t("goRegister")}</Link>
    </div>
  );
}

export function StatusBadge({ status }: { status: "pending" | "accepted" | "rejected" | "active" | "sold" }) {
  const { t } = useT();
  const cls = {
    pending: "bg-accent text-accent-foreground",
    accepted: "bg-success text-primary-foreground",
    active: "bg-secondary text-secondary-foreground",
    rejected: "bg-destructive text-destructive-foreground",
    sold: "bg-muted text-muted-foreground",
  }[status];
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${cls}`}>{t(status)}</span>;
}
