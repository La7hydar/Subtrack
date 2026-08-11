import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft, Plus, ChevronDown, Calendar, Bell, X, Trash2, Edit3,
  Check, ChevronRight, CreditCard, LogOut, Settings, User, ShieldCheck,
  Moon, Sun, Delete, Eye, EyeOff,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Subscription {
  id: string; name: string; icon: string;
  nextDate: string; nextDateISO: string;
  priceRaw: number; billingCycle: string;
}
type Screen = "onboarding" | "login" | "home" | "add" | "detail";

// ─── Constants & helpers ──────────────────────────────────────────────────────

const BILLING_CYCLES = ["Bulanan", "3 Bulan", "6 Bulan", "Tahunan", "Custom"];

const iconColors: Record<string, string> = {
  SP: "#1DB954", NF: "#E50914", GO: "#4285F4", YT: "#FF0000",
  DC: "#5865F2", AM: "#FF9900", AP: "#A2AAAD", MS: "#00A4EF",
};

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}
function colorFor(icon: string) { return iconColors[icon] ?? "#8080A0"; }
function fmtRupiah(n: number) { return "Rp " + n.toLocaleString("id-ID"); }
function daysUntil(iso: string) {
  const t = new Date(); t.setHours(0,0,0,0);
  const d = new Date(iso); d.setHours(0,0,0,0);
  return Math.round((d.getTime() - t.getTime()) / 86_400_000);
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

const SEED: Subscription[] = [
  { id:"1", name:"Spotify Premium",  icon:"SP", nextDate:"12 Jul 2026", nextDateISO:"2026-07-12", priceRaw:54900,  billingCycle:"Bulanan" },
  { id:"2", name:"Netflix Standard", icon:"NF", nextDate:"11 Jul 2026", nextDateISO:"2026-07-11", priceRaw:65000,  billingCycle:"Bulanan" },
  { id:"3", name:"Google One 100GB", icon:"GO", nextDate:"18 Jul 2026", nextDateISO:"2026-07-18", priceRaw:26900,  billingCycle:"Bulanan" },
  { id:"4", name:"YouTube Premium",  icon:"YT", nextDate:"22 Jul 2026", nextDateISO:"2026-07-22", priceRaw:49000,  billingCycle:"Bulanan" },
];

// ─── Shared components ────────────────────────────────────────────────────────

function IconBox({ icon, size = 44 }: { icon: string; size?: number }) {
  const c = colorFor(icon);
  return (
    <div className="rounded-xl flex items-center justify-center shrink-0 text-xs font-bold tracking-wider"
      style={{ width: size, height: size, backgroundColor: `${c}1A`, color: c, border: `1px solid ${c}35`, fontFamily:"'DM Mono',monospace" }}>
      {icon}
    </div>
  );
}

function Overlay({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end"
      style={{ backgroundColor:"rgba(10,8,30,0.5)", backdropFilter:"blur(6px)" }}
      onClick={onClose}>
      <div className="rounded-t-3xl overflow-hidden" style={{ backgroundColor:"var(--card)", border:"1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

// ─── PIN pad ──────────────────────────────────────────────────────────────────

function PinPad({ value, onChange, length = 4 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const digits = ["1","2","3","4","5","6","7","8","9","","0","⌫"];
  function press(d: string) {
    if (d === "⌫") { onChange(value.slice(0, -1)); return; }
    if (d === "") return;
    if (value.length < length) onChange(value + d);
  }
  return (
    <div className="space-y-4">
      {/* dots */}
      <div className="flex justify-center gap-4 mb-2">
        {Array.from({ length }).map((_, i) => (
          <div key={i} className="w-4 h-4 rounded-full transition-all duration-150"
            style={{ backgroundColor: i < value.length ? "var(--primary)" : "var(--border)", border: "2px solid var(--border)", transform: i < value.length ? "scale(1.1)" : "scale(1)" }} />
        ))}
      </div>
      {/* grid */}
      <div className="grid grid-cols-3 gap-3 px-4">
        {digits.map((d, i) => (
          <button key={i} onClick={() => press(d)}
            className="h-14 rounded-2xl text-lg font-semibold text-foreground flex items-center justify-center transition-all active:scale-95"
            style={{ backgroundColor: d === "⌫" ? "transparent" : "var(--secondary)", border: d === "⌫" ? "none" : "1px solid var(--border)" }}>
            {d === "⌫" ? <Delete size={20} className="text-muted-foreground" /> : d}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Onboarding (first-time setup) ───────────────────────────────────────────

function OnboardingScreen({ onDone }: { onDone: (email: string, pin: string) => void }) {
  const [step, setStep] = useState<"email" | "pin" | "confirm">("email");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [showEmail, setShowEmail] = useState(false);

  function nextFromEmail() {
    if (!email.includes("@") || !email.includes(".")) { setError("Masukkan email yang valid"); return; }
    setError(""); setStep("pin");
  }
  function nextFromPin() {
    if (pin.length < 4) return;
    setStep("confirm");
  }
  useEffect(() => {
    if (step === "confirm" && confirm.length === 4) {
      if (confirm !== pin) { setError("PIN tidak cocok"); setConfirm(""); }
      else { setError(""); onDone(email, pin); }
    }
  }, [confirm, step]);

  return (
    <div className="flex flex-col h-full bg-background px-6 pt-16 pb-10">
      <div className="mb-8">
        <p className="text-xs text-muted-foreground tracking-widest uppercase mb-1" style={{ fontFamily:"'DM Mono',monospace" }}>SubTrack</p>
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>
          {step === "email" ? "Selamat datang" : step === "pin" ? "Buat PIN" : "Konfirmasi PIN"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1" style={{ fontFamily:"'DM Sans',sans-serif" }}>
          {step === "email" ? "Masukkan email untuk memulai" : step === "pin" ? "PIN digunakan untuk masuk ke aplikasi" : "Ulangi PIN yang sama"}
        </p>
      </div>

      {step === "email" && (
        <div className="space-y-4 flex-1">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Email</label>
            <div className="relative">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && nextFromEmail()}
                placeholder="kamu@email.com"
                className="w-full rounded-xl px-4 py-3.5 text-sm text-foreground outline-none border border-border focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground"
                style={{ backgroundColor:"var(--input-background)", fontFamily:"'DM Sans',sans-serif", paddingRight:"3rem" }} />
              <button onClick={() => setShowEmail(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showEmail ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error && <p className="text-xs" style={{ color:"#E84040", fontFamily:"'DM Mono',monospace" }}>{error}</p>}
          </div>
          <button onClick={nextFromEmail}
            className="w-full py-4 rounded-2xl text-sm font-bold tracking-widest uppercase text-white transition-all hover:brightness-110 active:scale-[0.98]"
            style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)", boxShadow:"0 8px 24px rgba(123,111,245,0.35)", fontFamily:"'DM Sans',sans-serif", letterSpacing:"0.12em" }}>
            LANJUTKAN
          </button>
        </div>
      )}

      {(step === "pin" || step === "confirm") && (
        <div className="flex-1 flex flex-col">
          {error && <p className="text-xs text-center mb-4" style={{ color:"#E84040", fontFamily:"'DM Mono',monospace" }}>{error}</p>}
          <PinPad value={step === "pin" ? pin : confirm} onChange={step === "pin" ? setPin : setConfirm} />
          {step === "pin" && pin.length === 4 && (
            <button onClick={nextFromPin}
              className="mt-6 w-full py-4 rounded-2xl text-sm font-bold tracking-widest uppercase text-white transition-all hover:brightness-110 active:scale-[0.98]"
              style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)", boxShadow:"0 8px 24px rgba(123,111,245,0.35)", fontFamily:"'DM Sans',sans-serif", letterSpacing:"0.12em" }}>
              LANJUTKAN
            </button>
          )}
          {step === "confirm" && (
            <button onClick={() => { setStep("pin"); setPin(""); setConfirm(""); }} className="mt-4 text-xs text-center text-muted-foreground w-full" style={{ fontFamily:"'DM Mono',monospace" }}>
              ← Kembali ubah PIN
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Login screen ─────────────────────────────────────────────────────────────

function LoginScreen({ email, onLogin }: { email: string; onLogin: (pin: string) => boolean }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (pin.length === 4) {
      const ok = onLogin(pin);
      if (!ok) {
        setShake(true);
        setError("PIN salah, coba lagi");
        setTimeout(() => { setShake(false); setPin(""); setError(""); }, 800);
      }
    }
  }, [pin]);

  return (
    <div className="flex flex-col h-full bg-background px-6 pt-16 pb-10">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)" }}>
          <ShieldCheck size={28} className="text-white" />
        </div>
        <h1 className="text-xl font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>Masuk ke SubTrack</h1>
        <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily:"'DM Mono',monospace" }}>{email}</p>
      </div>
      <p className="text-sm text-center text-muted-foreground mb-6" style={{ fontFamily:"'DM Sans',sans-serif" }}>Masukkan PIN kamu</p>
      {error && <p className="text-xs text-center mb-3" style={{ color:"#E84040", fontFamily:"'DM Mono',monospace" }}>{error}</p>}
      <div style={{ transform: shake ? "translateX(-6px)" : "none", transition: "transform 0.08s ease" }}>
        <PinPad value={pin} onChange={setPin} />
      </div>
    </div>
  );
}

// ─── Notifications panel ──────────────────────────────────────────────────────

function NotificationsPanel({ subs, onClose }: { subs: Subscription[]; onClose: () => void }) {
  const upcoming = subs.map(s => ({ ...s, days: daysUntil(s.nextDateISO) }))
    .filter(s => s.days >= 0 && s.days <= 7).sort((a,b) => a.days - b.days);
  return (
    <Overlay onClose={onClose}>
      <div className="px-5 pt-5 pb-8">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>Notifikasi</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground" style={{ backgroundColor:"var(--secondary)" }}><X size={16}/></button>
        </div>
        {upcoming.length === 0
          ? <p className="text-sm text-muted-foreground text-center py-6" style={{ fontFamily:"'DM Sans',sans-serif" }}>Tidak ada tagihan dalam 7 hari ke depan.</p>
          : <div className="space-y-3">{upcoming.map(s => (
              <div key={s.id} className="flex items-center gap-3 p-3.5 rounded-2xl border"
                style={{ backgroundColor: s.days<=2 ? "rgba(232,64,64,0.08)" : "var(--secondary)", borderColor: s.days<=2 ? "rgba(232,64,64,0.25)" : "var(--border)" }}>
                <IconBox icon={s.icon} size={38}/>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate" style={{ fontFamily:"'DM Sans',sans-serif" }}>{s.name}</p>
                  <p className="text-xs mt-0.5" style={{ fontFamily:"'DM Mono',monospace", color: s.days<=2?"#E84040":"var(--muted-foreground)" }}>
                    {s.days===0?"Jatuh tempo hari ini!":s.days===1?"Besok jatuh tempo":`${s.days} hari lagi`}
                  </p>
                </div>
                <p className="text-sm font-semibold shrink-0" style={{ fontFamily:"'DM Mono',monospace" }}>{fmtRupiah(s.priceRaw)}</p>
              </div>
            ))}</div>}
      </div>
    </Overlay>
  );
}

// ─── Settings / Profile panel ─────────────────────────────────────────────────

function SettingsPanel({
  email, isDark, onToggleTheme, onChangeEmail, onChangePin, onLogout, onClose,
}: {
  email: string; isDark: boolean;
  onToggleTheme: () => void;
  onChangeEmail: (e: string) => void;
  onChangePin: (p: string) => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  type Sub = "email" | "pin" | null;
  const [sub, setSub] = useState<Sub>(null);

  // Email edit
  const [newEmail, setNewEmail] = useState(email);
  const [emailErr, setEmailErr] = useState("");

  // PIN change
  const [pinStep, setPinStep] = useState<"old"|"new"|"confirm">("old");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinErr, setPinErr] = useState("");

  const storedPin = localStorage.getItem("subtrack_pin") ?? "";

  function saveEmail() {
    if (!newEmail.includes("@") || !newEmail.includes(".")) { setEmailErr("Email tidak valid"); return; }
    onChangeEmail(newEmail); setSub(null); setEmailErr("");
  }

  useEffect(() => {
    if (sub !== "pin") return;
    if (pinStep === "old" && oldPin.length === 4) {
      if (oldPin !== storedPin) { setPinErr("PIN lama salah"); setTimeout(() => { setOldPin(""); setPinErr(""); }, 700); }
      else { setPinErr(""); setPinStep("new"); }
    }
    if (pinStep === "new" && newPin.length === 4) { setPinStep("confirm"); }
    if (pinStep === "confirm" && confirmPin.length === 4) {
      if (confirmPin !== newPin) { setPinErr("PIN tidak cocok"); setTimeout(() => { setConfirmPin(""); setPinErr(""); }, 700); }
      else { onChangePin(newPin); setSub(null); setPinStep("old"); setOldPin(""); setNewPin(""); setConfirmPin(""); }
    }
  }, [oldPin, newPin, confirmPin, pinStep, sub]);

  if (sub === "email") return (
    <Overlay onClose={onClose}>
      <div className="px-5 pt-5 pb-8 space-y-5">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={() => setSub(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground" style={{ backgroundColor:"var(--secondary)" }}><ArrowLeft size={16}/></button>
          <h3 className="text-base font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>Ubah Email</h3>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Email Baru</label>
          <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)}
            className="w-full rounded-xl px-4 py-3.5 text-sm text-foreground outline-none border border-border focus:border-primary/60 transition-all placeholder:text-muted-foreground"
            style={{ backgroundColor:"var(--input-background)", fontFamily:"'DM Sans',sans-serif" }} />
          {emailErr && <p className="text-xs" style={{ color:"#E84040", fontFamily:"'DM Mono',monospace" }}>{emailErr}</p>}
        </div>
        <button onClick={saveEmail}
          className="w-full py-3.5 rounded-2xl text-sm font-bold uppercase text-white tracking-widest"
          style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)", fontFamily:"'DM Sans',sans-serif", letterSpacing:"0.1em" }}>
          SIMPAN
        </button>
      </div>
    </Overlay>
  );

  if (sub === "pin") return (
    <Overlay onClose={onClose}>
      <div className="px-5 pt-5 pb-8">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => { setSub(null); setPinStep("old"); setOldPin(""); setNewPin(""); setConfirmPin(""); }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground" style={{ backgroundColor:"var(--secondary)" }}><ArrowLeft size={16}/></button>
          <h3 className="text-base font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>Ubah PIN</h3>
        </div>
        <p className="text-sm text-center text-muted-foreground mb-4" style={{ fontFamily:"'DM Sans',sans-serif" }}>
          {pinStep==="old"?"Masukkan PIN lama":pinStep==="new"?"Masukkan PIN baru":"Konfirmasi PIN baru"}
        </p>
        {pinErr && <p className="text-xs text-center mb-3" style={{ color:"#E84040", fontFamily:"'DM Mono',monospace" }}>{pinErr}</p>}
        <PinPad value={pinStep==="old"?oldPin:pinStep==="new"?newPin:confirmPin}
          onChange={pinStep==="old"?setOldPin:pinStep==="new"?setNewPin:setConfirmPin} />
      </div>
    </Overlay>
  );

  return (
    <Overlay onClose={onClose}>
      <div className="px-5 pt-5 pb-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-5 pb-5 border-b border-border">
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-base font-bold text-white shrink-0"
            style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)" }}>
            {initials(email.split("@")[0] || "U").slice(0,2).toUpperCase() || "??"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground truncate" style={{ fontFamily:"'DM Sans',sans-serif" }}>{email.split("@")[0]}</p>
            <p className="text-xs text-muted-foreground mt-0.5 truncate" style={{ fontFamily:"'DM Mono',monospace" }}>{email}</p>
          </div>
          <button onClick={onClose} className="ml-auto w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground shrink-0" style={{ backgroundColor:"var(--secondary)" }}><X size={16}/></button>
        </div>

        {/* Theme toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl mb-1" style={{ backgroundColor:"var(--secondary)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor:"var(--muted)" }}>
              {isDark ? <Moon size={16} className="text-primary"/> : <Sun size={16} className="text-primary"/>}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>Tema</p>
              <p className="text-xs text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>{isDark?"Mode Gelap":"Mode Terang"}</p>
            </div>
          </div>
          <button onClick={onToggleTheme}
            className="w-12 h-6 rounded-full transition-all relative shrink-0"
            style={{ backgroundColor: isDark ? "var(--primary)" : "var(--border)" }}>
            <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all"
              style={{ left: isDark ? "calc(100% - 22px)" : "2px" }} />
          </button>
        </div>

        {/* Menu items */}
        <div className="space-y-1 mt-3 mb-4">
          {([
            { icon: User, label: "Ubah Email", hint: email, action: () => setSub("email") },
            { icon: ShieldCheck, label: "Ubah PIN", hint: "****", action: () => setSub("pin") },
            { icon: Settings, label: "Pengaturan Notifikasi", hint: "Jatuh tempo & pengingat", action: () => {} },
          ] as const).map(({ icon: Icon, label, hint, action }) => (
            <button key={label} onClick={action}
              className="w-full flex items-center gap-3.5 p-3 rounded-xl text-left transition-colors hover:bg-secondary">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor:"var(--secondary)" }}>
                <Icon size={16} className="text-muted-foreground"/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>{label}</p>
                <p className="text-xs text-muted-foreground truncate" style={{ fontFamily:"'DM Mono',monospace" }}>{hint}</p>
              </div>
              <ChevronRight size={14} className="text-muted-foreground shrink-0"/>
            </button>
          ))}
        </div>

        <button onClick={onLogout} className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors hover:bg-destructive/10">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor:"rgba(232,64,64,0.1)" }}>
            <LogOut size={16} style={{ color:"#E84040" }}/>
          </div>
          <p className="text-sm font-medium" style={{ fontFamily:"'DM Sans',sans-serif", color:"#E84040" }}>Keluar</p>
        </button>
      </div>
    </Overlay>
  );
}

// ─── Home Dashboard ───────────────────────────────────────────────────────────

function HomeDashboard({ subs, email, isDark, onAdd, onSelect, onToggleTheme, onChangeEmail, onChangePin, onLogout }: {
  subs: Subscription[]; email: string; isDark: boolean;
  onAdd: () => void; onSelect: (s: Subscription) => void;
  onToggleTheme: () => void; onChangeEmail: (e: string) => void;
  onChangePin: (p: string) => void; onLogout: () => void;
}) {
  const [showNotifs, setShowNotifs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const total = subs.reduce((a, s) => a + s.priceRaw, 0);
  const urgent = subs.filter(s => daysUntil(s.nextDateISO) <= 3).length;
  const avg = subs.length > 0 ? Math.round(total / subs.length) : 0;
  const displayed = showAll ? subs : subs.slice(0, 3);

  return (
    <div className="flex flex-col h-full bg-background relative">
      <header className="flex items-center justify-between px-5 pt-12 pb-4">
        <div>
          <p className="text-xs text-muted-foreground tracking-widest uppercase mb-0.5" style={{ fontFamily:"'DM Mono',monospace" }}>Juli 2026</p>
          <h1 className="text-2xl font-bold text-foreground tracking-tight" style={{ fontFamily:"'DM Sans',sans-serif" }}>SubTrack</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowNotifs(true)}
            className="w-9 h-9 rounded-full flex items-center justify-center border border-border text-muted-foreground hover:text-foreground transition-colors relative"
            style={{ backgroundColor:"var(--secondary)" }}>
            <Bell size={16}/>
            {urgent > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center" style={{ backgroundColor:"#E84040" }}>{urgent}</span>}
          </button>
          <button onClick={() => setShowSettings(true)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white hover:opacity-90 transition-opacity"
            style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)" }}>
            {initials(email.split("@")[0] || "U").slice(0,2).toUpperCase() || "??"}
          </button>
        </div>
      </header>

      {/* Summary card */}
      <div className="mx-4 mt-2 mb-5">
        <div className="rounded-2xl p-5 relative overflow-hidden"
          style={{ background:"linear-gradient(135deg,#5B4FE9 0%,#7B5FD0 55%,#9B7FE0 100%)", border:"1px solid rgba(255,255,255,0.15)" }}>
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-20" style={{ background:"radial-gradient(circle,#fff,transparent 70%)" }}/>
          <p className="text-xs mb-1 tracking-wide uppercase" style={{ fontFamily:"'DM Mono',monospace", color:"rgba(255,255,255,0.7)" }}>Total Expense This Month</p>
          <p className="text-4xl font-bold mb-4" style={{ fontFamily:"'DM Mono',monospace", letterSpacing:"-0.02em", color:"#fff" }}>{fmtRupiah(total)}</p>
          <div className="flex gap-4">
            {[["Active", String(subs.length), false], ["Due Soon", String(urgent), urgent>0], ["Avg/sub", avg.toLocaleString("id-ID"), false]].map(([label, val, red], i) => (
              <div key={label as string} className="flex gap-4">
                {i > 0 && <div className="w-px" style={{ backgroundColor:"rgba(255,255,255,0.2)" }}/>}
                <div>
                  <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ fontFamily:"'DM Mono',monospace", color:"rgba(255,255,255,0.6)" }}>{label as string}</p>
                  <p className="text-lg font-semibold" style={{ fontFamily:"'DM Mono',monospace", color: red ? "#FFB3B3" : "#fff" }}>{val as string}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-5 mb-3">
        <p className="text-sm font-semibold text-foreground tracking-tight" style={{ fontFamily:"'DM Sans',sans-serif" }}>Your Active Subscriptions</p>
        {subs.length > 3 && (
          <button onClick={() => setShowAll(v => !v)} className="text-xs text-primary font-medium hover:opacity-80 transition-opacity" style={{ fontFamily:"'DM Sans',sans-serif" }}>
            {showAll ? "Sembunyikan" : `Lihat semua (${subs.length})`}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-28 space-y-2.5" style={{ scrollbarWidth:"none" }}>
        {subs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor:"var(--secondary)" }}>
              <CreditCard size={28} className="text-muted-foreground"/>
            </div>
            <p className="text-sm font-semibold text-foreground mb-1" style={{ fontFamily:"'DM Sans',sans-serif" }}>Belum ada langganan</p>
            <p className="text-xs text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>Tekan + untuk menambahkan</p>
          </div>
        )}
        {displayed.map(sub => {
          const days = daysUntil(sub.nextDateISO);
          const urg = days >= 0 && days <= 3;
          return (
            <button key={sub.id} onClick={() => onSelect(sub)}
              className="w-full flex items-center gap-3.5 rounded-2xl p-4 border border-border hover:border-primary/40 transition-all text-left"
              style={{ backgroundColor:"var(--card)" }}>
              <IconBox icon={sub.icon}/>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate mb-0.5" style={{ fontFamily:"'DM Sans',sans-serif" }}>{sub.name}</p>
                <div className="flex items-center gap-1.5">
                  <Calendar size={11} className="text-muted-foreground shrink-0"/>
                  <p className="text-xs" style={{ fontFamily:"'DM Mono',monospace", color: urg?"#E84040":"var(--muted-foreground)", fontWeight: urg?500:400 }}>
                    {urg && days===0 ? "⚠ Hari ini" : urg ? `⚠ ${sub.nextDate}` : sub.nextDate}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold shrink-0" style={{ fontFamily:"'DM Mono',monospace" }}>{fmtRupiah(sub.priceRaw)}</p>
                <ChevronRight size={14} className="text-muted-foreground shrink-0"/>
              </div>
            </button>
          );
        })}
      </div>

      <button onClick={onAdd}
        className="absolute bottom-8 right-6 w-14 h-14 rounded-full flex items-center justify-center text-white transition-transform hover:scale-105 active:scale-95"
        style={{ background:"linear-gradient(135deg,#7B6FF5,#B39DFF)", boxShadow:"0 8px 32px rgba(123,111,245,0.45)" }}>
        <Plus size={24} strokeWidth={2.5}/>
      </button>

      {showNotifs && <NotificationsPanel subs={subs} onClose={() => setShowNotifs(false)}/>}
      {showSettings && (
        <SettingsPanel
          email={email} isDark={isDark}
          onToggleTheme={onToggleTheme}
          onChangeEmail={(e) => { onChangeEmail(e); setShowSettings(false); }}
          onChangePin={onChangePin}
          onLogout={onLogout}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

// ─── Detail screen ────────────────────────────────────────────────────────────

function DetailScreen({ sub, onBack, onDelete, onSaveEdit }: {
  sub: Subscription; onBack: () => void;
  onDelete: (id: string) => void; onSaveEdit: (u: Subscription) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(sub.name);
  const [price, setPrice] = useState(String(sub.priceRaw));
  const [cycle, setCycle] = useState(BILLING_CYCLES.slice(0,-1).includes(sub.billingCycle) ? sub.billingCycle : "Custom");
  const [customDays, setCustomDays] = useState(BILLING_CYCLES.slice(0,-1).includes(sub.billingCycle) ? "" : sub.billingCycle.replace(" hari",""));
  const [date, setDate] = useState(sub.nextDateISO);
  const [showDrop, setShowDrop] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [saved, setSaved] = useState(false);

  const isCustom = cycle === "Custom";
  const resolvedCycle = isCustom ? (customDays ? `${customDays} hari` : "Custom") : cycle;
  const days = daysUntil(sub.nextDateISO);
  const urgent = days >= 0 && days <= 3;

  function handleSave() {
    const u: Subscription = { ...sub, name, priceRaw: Number(price), billingCycle: resolvedCycle, nextDateISO: date, nextDate: fmtDate(date) };
    setSaved(true);
    setTimeout(() => { setSaved(false); setEditing(false); onSaveEdit(u); }, 800);
  }

  const iBase = "w-full rounded-xl px-4 py-3.5 text-sm text-foreground outline-none border border-border focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all";
  const iStyle = { backgroundColor:"var(--input-background)", fontFamily:"'DM Sans',sans-serif" };

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="flex items-center gap-3 px-4 pt-12 pb-5">
        <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center border border-border text-muted-foreground hover:text-foreground transition-all" style={{ backgroundColor:"var(--card)" }}>
          <ArrowLeft size={18}/>
        </button>
        <h2 className="text-lg font-bold text-foreground flex-1 tracking-tight truncate" style={{ fontFamily:"'DM Sans',sans-serif" }}>
          {editing ? "Edit Langganan" : "Detail Langganan"}
        </h2>
        {!editing && (
          <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 text-xs text-primary font-semibold px-3 py-1.5 rounded-full border border-primary/30 hover:bg-primary/10 transition-colors">
            <Edit3 size={13}/> Edit
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-32 space-y-5" style={{ scrollbarWidth:"none" }}>
        <div className="rounded-2xl p-5 flex items-center gap-4 border border-border" style={{ backgroundColor:"var(--card)" }}>
          <IconBox icon={sub.icon} size={52}/>
          <div>
            <p className="text-lg font-bold text-foreground" style={{ fontFamily:"'DM Sans',sans-serif" }}>{sub.name}</p>
            <p className="text-2xl font-bold mt-0.5" style={{ fontFamily:"'DM Mono',monospace", color:"var(--primary)" }}>{fmtRupiah(sub.priceRaw)}</p>
            <p className="text-xs text-muted-foreground mt-0.5" style={{ fontFamily:"'DM Mono',monospace" }}>per {sub.billingCycle.toLowerCase()}</p>
          </div>
        </div>

        <div className="rounded-2xl px-4 py-3.5 flex items-center gap-3 border"
          style={{ backgroundColor: urgent?"rgba(232,64,64,0.06)":"rgba(123,111,245,0.07)", borderColor: urgent?"rgba(232,64,64,0.25)":"rgba(123,111,245,0.2)" }}>
          <Calendar size={16} style={{ color: urgent?"#E84040":"var(--primary)" }}/>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5" style={{ fontFamily:"'DM Mono',monospace" }}>Pembayaran berikutnya</p>
            <p className="text-sm font-semibold" style={{ fontFamily:"'DM Mono',monospace", color: urgent?"#E84040":"var(--foreground)" }}>
              {sub.nextDate} {urgent ? `· ${days===0?"Hari ini!":days+" hari lagi"}` : ""}
            </p>
          </div>
        </div>

        {editing && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Nama Layanan</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} className={iBase} style={iStyle}/>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Biaya (Rp)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>Rp</span>
                <input type="number" value={price} onChange={e => setPrice(e.target.value)} className={`${iBase} pl-10`} style={{ ...iStyle, fontFamily:"'DM Mono',monospace" }}/>
              </div>
            </div>
            <div className="space-y-2 relative">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Siklus Tagihan</label>
              <button type="button" onClick={() => setShowDrop(v=>!v)} className={`${iBase} flex items-center justify-between`} style={{ ...iStyle, color:"var(--foreground)" }}>
                <span>{cycle}</span>
                <ChevronDown size={16} className="text-muted-foreground" style={{ transform: showDrop?"rotate(180deg)":undefined, transition:"transform 0.2s" }}/>
              </button>
              {showDrop && (
                <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border border-border overflow-hidden z-10 shadow-xl" style={{ backgroundColor:"var(--popover)" }}>
                  {BILLING_CYCLES.map(c => (
                    <button key={c} type="button" onClick={() => { setCycle(c); setShowDrop(false); }}
                      className="w-full px-4 py-3 text-sm text-left text-foreground hover:bg-primary/10 transition-colors border-b border-border last:border-b-0 flex items-center justify-between"
                      style={{ fontFamily:"'DM Sans',sans-serif" }}>
                      <span>{c}</span>
                      {c==="Custom" && <span className="text-[10px] text-muted-foreground tracking-widest uppercase" style={{ fontFamily:"'DM Mono',monospace" }}>trial / bebas</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {isCustom && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Durasi (hari)</label>
                <div className="relative">
                  <input type="number" min="1" value={customDays} onChange={e => setCustomDays(e.target.value)} placeholder="cth: 7" className={iBase} style={{ ...iStyle, fontFamily:"'DM Mono',monospace", paddingRight:"4rem" }}/>
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>hari</span>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Tanggal Berikutnya</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"/>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className={`${iBase} pl-10`} style={{ ...iStyle, fontFamily:"'DM Mono',monospace", colorScheme:"light" }}/>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 px-4 pb-8 pt-4 space-y-3" style={{ background:"linear-gradient(to top,var(--background) 80%,transparent)" }}>
        {editing ? (
          <button onClick={handleSave} disabled={!name||!price}
            className="w-full py-4 rounded-2xl text-sm font-bold tracking-widest uppercase transition-all disabled:opacity-40 hover:brightness-110 active:scale-[0.98]"
            style={{ background: saved?"linear-gradient(135deg,#22c55e,#16a34a)":"linear-gradient(135deg,#7B6FF5,#B39DFF)", color:"#fff", fontFamily:"'DM Sans',sans-serif", letterSpacing:"0.12em", boxShadow:"0 8px 24px rgba(123,111,245,0.35)" }}>
            {saved ? "✓ TERSIMPAN" : "SIMPAN PERUBAHAN"}
          </button>
        ) : confirmDel ? (
          <div className="space-y-2">
            <p className="text-xs text-center text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>Yakin ingin menghapus {sub.name}?</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDel(false)} className="flex-1 py-3.5 rounded-2xl text-sm font-semibold border border-border text-foreground hover:bg-secondary transition-colors" style={{ fontFamily:"'DM Sans',sans-serif" }}>Batal</button>
              <button onClick={() => onDelete(sub.id)} className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white transition-colors" style={{ backgroundColor:"#E84040", fontFamily:"'DM Sans',sans-serif" }}>Hapus</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmDel(true)} className="w-full py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 border transition-colors hover:bg-destructive/10" style={{ borderColor:"rgba(232,64,64,0.3)", color:"#E84040", fontFamily:"'DM Sans',sans-serif" }}>
            <Trash2 size={16}/> Hapus Langganan
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Add form ─────────────────────────────────────────────────────────────────

function AddSubscriptionForm({ onBack, onSave }: { onBack: () => void; onSave: (s: Subscription) => void }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [cycle, setCycle] = useState("");
  const [customDays, setCustomDays] = useState("");
  const [date, setDate] = useState("");
  const [showDrop, setShowDrop] = useState(false);
  const [saved, setSaved] = useState(false);

  const isCustom = cycle === "Custom";
  const resolvedCycle = isCustom ? (customDays ? `${customDays} hari` : "Custom") : cycle || "Bulanan";

  function handleSave() {
    const s: Subscription = { id: String(Date.now()), name, icon: initials(name).slice(0,2), priceRaw: Number(cost), billingCycle: resolvedCycle, nextDateISO: date, nextDate: date ? fmtDate(date) : "—" };
    setSaved(true);
    setTimeout(() => onSave(s), 800);
  }

  const iBase = "w-full rounded-xl px-4 py-3.5 text-sm text-foreground outline-none border border-border focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground";
  const iStyle = { backgroundColor:"var(--input-background)", fontFamily:"'DM Sans',sans-serif" };

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="flex items-center gap-3 px-4 pt-12 pb-5">
        <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center border border-border text-muted-foreground hover:text-foreground transition-all" style={{ backgroundColor:"var(--card)" }}>
          <ArrowLeft size={18}/>
        </button>
        <h2 className="text-lg font-bold text-foreground tracking-tight" style={{ fontFamily:"'DM Sans',sans-serif" }}>Add Subscription</h2>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-32 space-y-5" style={{ scrollbarWidth:"none" }}>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Service Name</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Netflix, Spotify..." className={iBase} style={iStyle}/>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Monthly Cost (Rp)</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground select-none" style={{ fontFamily:"'DM Mono',monospace" }}>Rp</span>
            <input type="number" value={cost} onChange={e => setCost(e.target.value)} placeholder="0" className={`${iBase} pl-10`} style={{ ...iStyle, fontFamily:"'DM Mono',monospace" }}/>
          </div>
        </div>
        <div className="space-y-2 relative">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Billing Cycle</label>
          <button type="button" onClick={() => setShowDrop(v=>!v)} className={`${iBase} flex items-center justify-between text-left`} style={{ ...iStyle, color: cycle?"var(--foreground)":"var(--muted-foreground)" }}>
            <span>{cycle || "Select billing cycle"}</span>
            <ChevronDown size={16} className="text-muted-foreground shrink-0" style={{ transform: showDrop?"rotate(180deg)":undefined, transition:"transform 0.2s" }}/>
          </button>
          {showDrop && (
            <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border border-border overflow-hidden z-10 shadow-xl" style={{ backgroundColor:"var(--popover)" }}>
              {BILLING_CYCLES.map(c => (
                <button key={c} type="button" onClick={() => { setCycle(c); setShowDrop(false); }}
                  className="w-full px-4 py-3 text-sm text-left text-foreground hover:bg-primary/10 transition-colors border-b border-border last:border-b-0 flex items-center justify-between"
                  style={{ fontFamily:"'DM Sans',sans-serif" }}>
                  <span>{c}</span>
                  {c==="Custom" && <span className="text-[10px] text-muted-foreground tracking-widest uppercase" style={{ fontFamily:"'DM Mono',monospace" }}>trial / bebas</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        {isCustom && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>Durasi Trial (hari)</label>
            <div className="relative">
              <input type="number" min="1" value={customDays} onChange={e => setCustomDays(e.target.value)} placeholder="cth: 7" className={iBase} style={{ ...iStyle, fontFamily:"'DM Mono',monospace", paddingRight:"4rem" }}/>
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none" style={{ fontFamily:"'DM Mono',monospace" }}>hari</span>
            </div>
            {customDays && Number(customDays) > 0 && <p className="text-xs text-primary px-1" style={{ fontFamily:"'DM Mono',monospace" }}>Tagihan setiap {customDays} hari sekali</p>}
          </div>
        )}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily:"'DM Mono',monospace" }}>First Payment Date</label>
          <div className="relative">
            <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"/>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={`${iBase} pl-10`} style={{ ...iStyle, fontFamily:"'DM Mono',monospace", colorScheme:"light" }}/>
          </div>
        </div>
        {(name || cost) && (
          <div className="rounded-2xl p-4 border border-primary/20" style={{ backgroundColor:"rgba(123,111,245,0.07)" }}>
            <p className="text-[10px] text-primary uppercase tracking-widest mb-2" style={{ fontFamily:"'DM Mono',monospace" }}>Preview</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold" style={{ backgroundColor:"rgba(123,111,245,0.12)", color:"var(--primary)", fontFamily:"'DM Mono',monospace" }}>
                {initials(name||"?").slice(0,2)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate" style={{ fontFamily:"'DM Sans',sans-serif" }}>{name||"—"}</p>
                <p className="text-xs text-muted-foreground" style={{ fontFamily:"'DM Mono',monospace" }}>{resolvedCycle}</p>
              </div>
              <p className="text-sm font-semibold text-primary shrink-0" style={{ fontFamily:"'DM Mono',monospace" }}>{cost?fmtRupiah(Number(cost)):"—"}</p>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 px-4 pb-8 pt-4" style={{ background:"linear-gradient(to top,var(--background) 80%,transparent)" }}>
        <button onClick={handleSave} disabled={!name||!cost||(isCustom&&!customDays)}
          className="w-full py-4 rounded-2xl text-sm font-bold tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98]"
          style={{ background: saved?"linear-gradient(135deg,#22c55e,#16a34a)":"linear-gradient(135deg,#7B6FF5,#B39DFF)", color:"#fff", fontFamily:"'DM Sans',sans-serif", boxShadow:(!name||!cost)?"none":"0 8px 24px rgba(123,111,245,0.35)", letterSpacing:"0.12em" }}>
          {saved ? <span className="flex items-center justify-center gap-2"><Check size={16}/> TERSIMPAN</span> : "SIMPAN LAYANAN"}
        </button>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [subs, setSubs] = useState<Subscription[]>(() => {
    try { const s = localStorage.getItem("subtrack_subs"); return s ? JSON.parse(s) : SEED; } catch { return SEED; }
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = localStorage.getItem("subtrack_dark");
    return stored === null ? true : stored === "true";
  });
  const [email, setEmail] = useState(() => localStorage.getItem("subtrack_email") ?? "");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [screen, setScreen] = useState<Screen>(() => {
    const hasUser = !!localStorage.getItem("subtrack_pin");
    return hasUser ? "login" : "onboarding";
  });
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);

  // Persist subs
  useEffect(() => { localStorage.setItem("subtrack_subs", JSON.stringify(subs)); }, [subs]);
  useEffect(() => { localStorage.setItem("subtrack_dark", String(isDark)); }, [isDark]);

  function handleOnboardingDone(e: string, pin: string) {
    localStorage.setItem("subtrack_email", e);
    localStorage.setItem("subtrack_pin", pin);
    setEmail(e);
    setIsLoggedIn(true);
    setScreen("home");
  }

  function handleLogin(pin: string): boolean {
    const stored = localStorage.getItem("subtrack_pin") ?? "";
    if (pin === stored) { setIsLoggedIn(true); setScreen("home"); return true; }
    return false;
  }

  function handleLogout() {
    setIsLoggedIn(false);
    setScreen("login");
  }

  function handleChangeEmail(e: string) {
    localStorage.setItem("subtrack_email", e);
    setEmail(e);
  }

  function handleChangePin(p: string) {
    localStorage.setItem("subtrack_pin", p);
  }

  // Outer bg adapts to theme
  const outerBg = isDark
    ? "linear-gradient(135deg,#2A1F5A 0%,#1A1535 60%,#0F0D25 100%)"
    : "linear-gradient(135deg,#c7c0ff 0%,#e0d8ff 40%,#d4caff 100%)";

  return (
    <div className={isDark ? "dark" : ""} style={{ minHeight:"100vh" }}>
      <div className="relative w-full min-h-screen overflow-hidden" style={{ background: outerBg }}>

        {screen === "onboarding" && <OnboardingScreen onDone={handleOnboardingDone}/>}
        {screen === "login" && <LoginScreen email={email} onLogin={handleLogin}/>}
        {screen === "home" && (
          <HomeDashboard
            subs={subs} email={email} isDark={isDark}
            onAdd={() => setScreen("add")}
            onSelect={s => { setSelectedSub(s); setScreen("detail"); }}
            onToggleTheme={() => setIsDark(v => !v)}
            onChangeEmail={handleChangeEmail}
            onChangePin={handleChangePin}
            onLogout={handleLogout}
          />
        )}
        {screen === "add" && (
          <AddSubscriptionForm onBack={() => setScreen("home")} onSave={s => { setSubs(p => [...p, s]); setScreen("home"); }}/>
        )}
        {screen === "detail" && selectedSub && (
          <DetailScreen
            sub={selectedSub}
            onBack={() => setScreen("home")}
            onDelete={id => { setSubs(p => p.filter(s => s.id !== id)); setScreen("home"); }}
            onSaveEdit={u => { setSubs(p => p.map(s => s.id===u.id?u:s)); setSelectedSub(u); }}
          />
        )}
      </div>
    </div>
  );
}
