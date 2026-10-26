import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { useT } from "@/lib/i18n";
import { useCurrentUser, clearStore, refreshStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import "@lovable.dev/cloud-auth-js/styles.css";
import { Button } from "@/components/ui/button";
import { PHONE_RE } from "@/lib/rules";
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

function Register() {
  const { t } = useT(); const user = useCurrentUser(); const navigate = useNavigate();
  const [mode,setMode] = useState<"signup"|"login">("login");
  const [role,setRole] = useState<"farmer"|"buyer">(Route.useSearch().role ?? "farmer");
  const [f,setF] = useState({email:"",password:"",name:"",phone:"",district:"",extra:""});
  const [note,setNote] = useState(""); const [busy,setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setNote("");
    try {
      if (mode === "signup" && (!f.name.trim() || !f.district.trim() || !PHONE_RE.test(f.phone))) throw new Error(t("errRequired"));
      const result = mode === "login" ? await supabase.auth.signInWithPassword({email:f.email,password:f.password}) : await supabase.auth.signUp({email:f.email,password:f.password,options:{emailRedirectTo:window.location.origin,data:{name:f.name,district:f.district,phone:f.phone,role,village:role==="farmer"?f.extra:null,business:role==="buyer"?f.extra:null}}});
      if (result.error) throw result.error;
      if (result.data.session) { await refreshStore(); await navigate({to:"/dashboard"}); } else setNote(t("checkEmail"));
    } catch(e) { setNote(e instanceof Error ? e.message : t("errRequired")); } finally {setBusy(false);}
  };
  const social = async (provider:"google"|"lovable") => { const result=await lovable.auth.signInWithOAuth(provider,{redirect_uri:window.location.origin}); if(result.error) setNote(result.error.message); else if(!result.redirected) {await refreshStore(); await navigate({to:"/dashboard"});} };
  const field = (key:keyof typeof f,label:string,type="text") => <label className="block space-y-1 font-semibold">{label}<input className="field" type={type} required={key!=="extra"} minLength={key==="password"?8:undefined} value={f[key]} onChange={e=>setF({...f,[key]:e.target.value})}/></label>;
  if(user) return <div className="mx-auto max-w-lg space-y-4"><h1 className="text-2xl font-bold">{t("navAccount")}</h1><p>{t("signedInAs")} <b>{user.name}</b> · {t(user.role)}</p><Link to="/admin" className="btn btn-outline w-full">{t("adminTitle")}</Link><Button className="btn w-full" onClick={async()=>{clearStore();await supabase.auth.signOut();await navigate({to:"/register",replace:true});}}>{t("logout")}</Button></div>;
  return <div className="mx-auto max-w-lg space-y-4"><form onSubmit={submit} className="space-y-4"><h1 className="text-2xl font-bold">{mode==="login"?t("signIn"):t("registerTitle")}</h1><div className="grid grid-cols-2 gap-2">{(["login","signup"] as const).map(m=><Button type="button" variant={mode===m?"default":"outline"} className="btn" key={m} onClick={()=>setMode(m)}>{m==="login"?t("signIn"):t("create")}</Button>)}</div>{field("email",t("email"),"email")}{field("password",t("password"),"password")}{mode==="signup"&&<><div className="grid grid-cols-2 gap-2">{(["farmer","buyer"] as const).map(r=><Button key={r} type="button" className="btn" variant={role===r?"default":"outline"} onClick={()=>setRole(r)}>{t(r)}</Button>)}</div>{field("name",t("name"))}{field("phone",t("phone"),"tel")}{field("district",t("location"))}{field("extra",role==="farmer"?t("village"):t("business"))}</>}
  <Button className="btn w-full" disabled={busy}>{mode==="login"?t("signIn"):t("create")}</Button></form><Button className="btn w-full" variant="outline" onClick={()=>social("google")}>{t("google")}</Button><Button className="lovable-auth-button w-full" onClick={()=>social("lovable")}>{t("lovable")}</Button><Button variant="link" onClick={async()=>{const {error}=await supabase.auth.resetPasswordForEmail(f.email,{redirectTo:window.location.origin+"/reset-password"});setNote(error?error.message:t("resetSent"));}}>{t("forgot")}</Button>{note&&<p role="status" className="text-primary">{note}</p>}</div>;
}
