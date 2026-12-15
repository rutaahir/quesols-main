import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

type GateStatus = "checking" | "locked" | "verifying" | "unlocking" | "unlocked" | "error";

const FLOATING_TOKENS = [
  { label: "A-104", meta: "Desk 03 · Now serving", x: "9%", y: "18%", rotate: -6, delay: 0, depth: 18 },
  { label: "B-021", meta: "3 ahead · ~6 min", x: "78%", y: "16%", rotate: 5, delay: 0.7, depth: 24 },
  { label: "C-009", meta: "VIP Appointment", x: "11%", y: "74%", rotate: 4, delay: 1.4, depth: 16 },
  { label: "Q-LIVE", meta: "Protected Workspace", x: "76%", y: "72%", rotate: -5, delay: 2.1, depth: 22 },
] as const;

const UNLOCK_PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const distance = 68 + (i % 3) * 14;
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    scale: i % 2 === 0 ? 1 : 0.7,
    color: i % 3 === 0 ? "var(--emerald)" : i % 3 === 1 ? "var(--primary)" : "var(--violet)",
  };
});

export function PasscodeGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<GateStatus>("checking");
  const [passcode, setPasscode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [backendError, setBackendError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Cursor parallax values (centered -0.5 to 0.5)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 24, mass: 0.5 });

  // Spotlight position in viewport %
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(42);
  const smoothSpotX = useSpring(spotX, { stiffness: 120, damping: 28 });
  const smoothSpotY = useSpring(spotY, { stiffness: 120, damping: 28 });

  const spotlightBg = useTransform(
    [smoothSpotX, smoothSpotY],
    ([x, y]) =>
      `radial-gradient(620px circle at ${x}% ${y}%, color-mix(in oklab, var(--primary) 13%, transparent), color-mix(in oklab, var(--violet) 6%, transparent) 38%, transparent 72%)`,
  );

  const cardRotateX = useTransform(smoothY, [-0.5, 0.5], [3.5, -3.5]);
  const cardRotateY = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);

  const checkStatus = async () => {
    setStatus("checking");
    setBackendError(null);
    try {
      const res = await fetch("/api/site-passcode/status/", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { enabled?: boolean; unlocked?: boolean };
      if (!data.enabled || data.unlocked) {
        setStatus("unlocked");
      } else {
        setStatus("locked");
      }
    } catch {
      setBackendError("Unable to reach the access server. Please ensure the backend is running.");
      setStatus("error");
    }
  };

  useEffect(() => {
    void checkStatus();
  }, []);

  useEffect(() => {
    if (status !== "locked") return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 260);
    return () => window.clearTimeout(id);
  }, [status]);

  // Prevent background scroll while locked
  useEffect(() => {
    if (status === "unlocked") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [status]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
    spotX.set((e.clientX / window.innerWidth) * 100);
    spotY.set((e.clientY / window.innerHeight) * 100);
  };

  const handleKeyState = (e: KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = passcode.trim();
    if (!trimmed) {
      setErrorMessage("Please enter the access passcode.");
      setShakeCount((c) => c + 1);
      inputRef.current?.focus();
      return;
    }

    setStatus("verifying");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/site-passcode/verify/", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };

      if (res.ok && data.ok) {
        setStatus("unlocking");
        window.setTimeout(() => {
          setStatus("unlocked");
        }, 950);
        return;
      }

      setStatus("locked");
      setErrorMessage(data.error || "Incorrect passcode. Please try again.");
      setShakeCount((c) => c + 1);
      setPasscode("");
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } catch {
      setStatus("locked");
      setErrorMessage("Connection error while verifying. Please try again.");
      setShakeCount((c) => c + 1);
    }
  };

  const isUnlocked = status === "unlocked";
  const isUnlocking = status === "unlocking";
  const isVerifying = status === "verifying";
  const isChecking = status === "checking";

  return (
    <>
      {isUnlocked && children}

      <AnimatePresence mode="wait">
        {!isUnlocked && (
          <motion.div
            key="passcode-gate"
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 1.03,
              filter: prefersReducedMotion ? "none" : "blur(10px)",
            }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            onMouseMove={handleMouseMove}
            className="fixed inset-0 z-[9999] flex min-h-screen w-full items-center justify-center overflow-hidden bg-background px-4 py-10 selection:bg-primary/20"
            role="dialog"
            aria-modal="true"
            aria-labelledby="passcode-gate-title"
          >
            {/* Atmospheric aurora backdrop */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div
                className="absolute -top-[22%] -left-[12%] h-[58vw] w-[58vw] max-h-[680px] max-w-[680px] rounded-full opacity-55 blur-[100px] animate-float"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in oklab, var(--primary) 26%, transparent), transparent 68%)",
                }}
              />
              <div
                className="absolute -right-[14%] -bottom-[24%] h-[56vw] w-[56vw] max-h-[660px] max-w-[660px] rounded-full opacity-50 blur-[110px]"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in oklab, var(--violet) 26%, transparent), transparent 68%)",
                  animation: prefersReducedMotion ? undefined : "float-slow 9s var(--ease-smooth) infinite reverse",
                }}
              />
              <div
                className="absolute top-[28%] right-[18%] h-[34vw] w-[34vw] max-h-[420px] max-w-[420px] rounded-full opacity-45 blur-[95px]"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in oklab, var(--ice) 75%, transparent), transparent 70%)",
                }}
              />
              <div
                className="absolute bottom-[18%] left-[22%] h-[22vw] w-[22vw] max-h-[280px] max-w-[280px] rounded-full opacity-25 blur-[90px]"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in oklab, var(--coral) 55%, transparent), transparent 72%)",
                }}
              />
              {/* Faint architectural grid */}
              <div className="grid-faint absolute inset-0 opacity-75" />
              {/* Cursor spotlight */}
              {!prefersReducedMotion && (
                <motion.div className="absolute inset-0" style={{ background: spotlightBg }} />
              )}
            </div>

            {/* Ambient floating glass queue-token capsules (desktop) */}
            <div className="pointer-events-none absolute inset-0 hidden lg:block">
              {FLOATING_TOKENS.map((token) => (
                <FloatingTokenCard
                  key={token.label}
                  token={token}
                  smoothX={smoothX}
                  smoothY={smoothY}
                  disabled={!!prefersReducedMotion}
                />
              ))}
            </div>

            {/* Main glass vault card */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: isUnlocking ? 0.98 : 1,
              }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={
                prefersReducedMotion
                  ? {}
                  : {
                      perspective: 1200,
                      rotateX: cardRotateX,
                      rotateY: cardRotateY,
                      transformStyle: "preserve-3d",
                    }
              }
              className="relative z-10 w-full max-w-[440px]"
            >
              {/* Soft outer ambient glow behind card */}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -inset-1 rounded-[2rem] opacity-55 blur-2xl transition-colors duration-700",
                  isUnlocking
                    ? "bg-emerald/35"
                    : errorMessage
                      ? "bg-destructive/25"
                      : "bg-gradient-to-br from-primary/25 via-violet/20 to-ice/35",
                )}
              />

              {/* Shake wrapper for invalid passcode */}
              <motion.div
                key={shakeCount}
                initial={shakeCount > 0 && !prefersReducedMotion ? { x: 0 } : false}
                animate={
                  shakeCount > 0 && !prefersReducedMotion
                    ? { x: [0, -11, 10, -7, 6, -3, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.44, ease: "easeOut" }}
                className={cn(
                  "glass relative overflow-hidden rounded-[1.75rem] border transition-colors duration-500",
                  isUnlocking
                    ? "border-emerald/45"
                    : errorMessage
                      ? "border-destructive/40"
                      : "border-white/70 dark:border-white/15",
                )}
                style={{ boxShadow: "var(--shadow-lift)" }}
              >
                {/* Top specular status bar */}
                <div className="relative h-1.5 w-full overflow-hidden bg-muted/60">
                  <motion.div
                    className={cn(
                      "h-full w-full transition-colors duration-500",
                      isUnlocking
                        ? "bg-emerald"
                        : errorMessage
                          ? "bg-destructive"
                          : "bg-brand",
                    )}
                    initial={false}
                    animate={
                      isVerifying || isChecking
                        ? { x: ["-100%", "100%"] }
                        : { x: "0%" }
                    }
                    transition={
                      isVerifying || isChecking
                        ? { duration: 1.05, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.4 }
                    }
                  />
                </div>

                <div className="px-7 pt-8 pb-7 sm:px-9 sm:pt-9 sm:pb-8">
                  {/* Brand header */}
                  <div className="flex flex-col items-center text-center">
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.08 }}
                      className="mb-5 flex h-12 items-center justify-center overflow-hidden"
                    >
                      <Logo size={26} />
                    </motion.div>

                    {/* Animated Shield / Lock emblem */}
                    <div className="relative mb-6 flex h-20 w-20 items-center justify-center">
                      {/* Ambient breathing ring */}
                      <motion.div
                        aria-hidden="true"
                        animate={
                          isUnlocking
                            ? { scale: [1, 1.55], opacity: [0.6, 0] }
                            : prefersReducedMotion
                              ? { scale: 1, opacity: 0.35 }
                              : { scale: [1, 1.16, 1], opacity: [0.35, 0.16, 0.35] }
                        }
                        transition={
                          isUnlocking
                            ? { duration: 0.7, ease: "easeOut" }
                            : { duration: 3, repeat: Infinity, ease: "easeInOut" }
                        }
                        className={cn(
                          "absolute inset-0 rounded-full border",
                          isUnlocking
                            ? "border-emerald/70"
                            : errorMessage
                              ? "border-destructive/60"
                              : "border-primary/40",
                        )}
                      />

                      {/* Spinning halo while checking/verifying */}
                      {(isVerifying || isChecking) && (
                        <motion.div
                          aria-hidden="true"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
                          className="absolute -inset-1 rounded-full"
                          style={{
                            background:
                              "conic-gradient(from 0deg, transparent 0deg, var(--primary) 130deg, var(--violet) 220deg, transparent 310deg)",
                            mask: "radial-gradient(farthest-side, transparent calc(100% - 2.5px), black calc(100% - 2px))",
                            WebkitMask:
                              "radial-gradient(farthest-side, transparent calc(100% - 2.5px), black calc(100% - 2px))",
                          }}
                        />
                      )}

                      {/* Unlock celebratory particle burst */}
                      {isUnlocking &&
                        !prefersReducedMotion &&
                        UNLOCK_PARTICLES.map((p) => (
                          <motion.span
                            key={p.id}
                            aria-hidden="true"
                            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                            animate={{ x: p.x, y: p.y, scale: [0, p.scale, 0], opacity: [1, 1, 0] }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute h-2 w-2 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                        ))}

                      {/* Core icon medallion */}
                      <motion.div
                        animate={
                          isUnlocking
                            ? { scale: [1, 1.12, 1], rotate: [0, -6, 0] }
                            : { scale: 1, rotate: 0 }
                        }
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className={cn(
                          "relative flex h-16 w-16 items-center justify-center rounded-2xl border shadow-sm transition-colors duration-500",
                          isUnlocking
                            ? "border-emerald/40 bg-emerald/12 text-emerald"
                            : errorMessage
                              ? "border-destructive/35 bg-destructive/10 text-destructive"
                              : "border-primary/20 bg-gradient-to-br from-primary/12 via-violet/10 to-ice/40 text-primary",
                        )}
                      >
                        <AnimatePresence mode="wait">
                          {isUnlocking ? (
                            <motion.div
                              key="icon-check"
                              initial={{ scale: 0.4, rotate: -25, opacity: 0 }}
                              animate={{ scale: 1, rotate: 0, opacity: 1 }}
                              exit={{ scale: 0.6, opacity: 0 }}
                              transition={{ type: "spring", stiffness: 380, damping: 20 }}
                            >
                              <Check className="h-7 w-7" strokeWidth={2.75} />
                            </motion.div>
                          ) : isChecking || isVerifying ? (
                            <motion.div
                              key="icon-loading"
                              initial={{ scale: 0.7, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.7, opacity: 0 }}
                            >
                              <Loader2 className="h-6 w-6 animate-spin" />
                            </motion.div>
                          ) : (
                            <motion.div
                              key="icon-lock"
                              initial={{ scale: 0.7, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.7, opacity: 0 }}
                            >
                              <Lock className="h-6 w-6" strokeWidth={2.1} />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </div>

                    {/* Heading copy */}
                    <AnimatePresence mode="wait">
                      {isUnlocking ? (
                        <motion.div
                          key="copy-unlocked"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.28 }}
                        >
                          <h1
                            id="passcode-gate-title"
                            className="font-display text-2xl font-bold tracking-tight text-foreground"
                          >
                            Access granted
                          </h1>
                          <p className="mt-1.5 text-sm text-muted-foreground">
                            Welcome to Quesole. Opening your workspace…
                          </p>
                        </motion.div>
                      ) : isChecking ? (
                        <motion.div
                          key="copy-checking"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                        >
                          <h1
                            id="passcode-gate-title"
                            className="font-display text-2xl font-bold tracking-tight text-foreground"
                          >
                            Verifying session
                          </h1>
                          <p className="mt-1.5 text-sm text-muted-foreground">
                            Checking your secure access status…
                          </p>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="copy-locked"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.3 }}
                        >
                          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-[11px] font-semibold tracking-wide text-primary uppercase">
                            <Sparkles className="h-3 w-3" />
                            Private Access
                          </div>
                          <h1
                            id="passcode-gate-title"
                            className="font-display text-[1.65rem] leading-tight font-bold tracking-tight text-foreground"
                          >
                            Enter passcode to continue
                          </h1>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            This workspace is passcode-protected. Please enter your access password to view Quesole.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Body: Form / Loading skeleton / Backend error */}
                  <div className="mt-7">
                    {status === "checking" && (
                      <div className="space-y-3" aria-hidden="true">
                        <div className="h-12 w-full animate-pulse rounded-xl bg-muted/80" />
                        <div className="h-12 w-full animate-pulse rounded-xl bg-muted/60" />
                      </div>
                    )}

                    {status === "error" && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-4 text-center"
                      >
                        <div className="rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                          {backendError}
                        </div>
                        <button
                          type="button"
                          onClick={() => void checkStatus()}
                          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Retry connection
                        </button>
                      </motion.div>
                    )}

                    {(status === "locked" || status === "verifying" || status === "unlocking") && (
                      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div className="space-y-2">
                          <label htmlFor="site-passcode-input" className="sr-only">
                            Access passcode
                          </label>
                          <div className="group relative">
                            <KeyRound className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary" />
                            <input
                              ref={inputRef}
                              id="site-passcode-input"
                              type={showPassword ? "text" : "password"}
                              value={passcode}
                              disabled={isVerifying || isUnlocking}
                              autoComplete="current-password"
                              placeholder="Enter access passcode"
                              onChange={(e) => {
                                setPasscode(e.target.value);
                                if (errorMessage) setErrorMessage(null);
                              }}
                              onKeyUp={handleKeyState}
                              onKeyDown={handleKeyState}
                              className={cn(
                                "h-12.5 w-full rounded-xl border bg-surface/90 pr-20 pl-11 text-sm font-medium text-foreground placeholder:text-muted-foreground/70 transition-all duration-200 outline-none",
                                "focus:border-primary/60 focus:ring-4 focus:ring-primary/14",
                                "disabled:cursor-not-allowed disabled:opacity-65",
                                errorMessage
                                  ? "border-destructive/55 focus:border-destructive focus:ring-destructive/15"
                                  : "border-input",
                                !showPassword && passcode.length > 0 && "font-mono tracking-[0.18em]",
                              )}
                            />
                            <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-0.5">
                              {passcode.length > 0 && !isVerifying && !isUnlocking && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPasscode("");
                                    setErrorMessage(null);
                                    inputRef.current?.focus();
                                  }}
                                  aria-label="Clear passcode"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide passcode" : "Show passcode"}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Caps Lock + Error feedback */}
                          <AnimatePresence initial={false}>
                            {errorMessage && (
                              <motion.p
                                key="err"
                                initial={{ opacity: 0, y: -4, height: 0 }}
                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                exit={{ opacity: 0, y: -4, height: 0 }}
                                className="px-1 text-xs font-medium text-destructive"
                                role="alert"
                              >
                                {errorMessage}
                              </motion.p>
                            )}
                            {capsLockOn && !errorMessage && (
                              <motion.p
                                key="caps"
                                initial={{ opacity: 0, y: -4, height: 0 }}
                                animate={{ opacity: 1, y: 0, height: "auto" }}
                                exit={{ opacity: 0, y: -4, height: 0 }}
                                className="px-1 text-xs font-medium text-amber"
                              >
                                Caps Lock is on
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>

                        <motion.button
                          type="submit"
                          disabled={isVerifying || isUnlocking}
                          whileHover={isVerifying || isUnlocking ? {} : { y: -1.5 }}
                          whileTap={isVerifying || isUnlocking ? {} : { scale: 0.985 }}
                          className={cn(
                            "group relative flex h-12.5 w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-300",
                            isUnlocking ? "bg-emerald" : "bg-brand",
                            "disabled:cursor-not-allowed disabled:opacity-90",
                          )}
                        >
                          {/* Subtle sheen sweep on hover */}
                          {!isVerifying && !isUnlocking && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/22 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                            />
                          )}
                          {isUnlocking ? (
                            <>
                              <Check className="h-4 w-4" strokeWidth={2.5} />
                              <span>Unlocked</span>
                            </>
                          ) : isVerifying ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Verifying…</span>
                            </>
                          ) : (
                            <>
                              <span>Unlock website</span>
                              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                            </>
                          )}
                        </motion.button>
                      </form>
                    )}
                  </div>

                  {/* Footer trust badge */}
                  <div className="mt-7 flex items-center justify-between border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald" />
                      Quesole Access Gate
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      Press
                      <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground">
                        Enter
                      </kbd>
                      to unlock
                    </span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function FloatingTokenCard({
  token,
  smoothX,
  smoothY,
  disabled,
}: {
  token: (typeof FLOATING_TOKENS)[number];
  smoothX: ReturnType<typeof useSpring>;
  smoothY: ReturnType<typeof useSpring>;
  disabled: boolean;
}) {
  const x = useTransform(smoothX, [-0.5, 0.5], [-token.depth, token.depth]);
  const y = useTransform(smoothY, [-0.5, 0.5], [-token.depth * 0.75, token.depth * 0.75]);

  return (
    <motion.div
      style={{
        left: token.x,
        top: token.y,
        x: disabled ? 0 : x,
        y: disabled ? 0 : y,
        rotate: token.rotate,
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={
        disabled
          ? { opacity: 0.55, scale: 1 }
          : { opacity: [0.5, 0.72, 0.5], scale: 1, y: [0, -10, 0] }
      }
      transition={
        disabled
          ? { duration: 0.6 }
          : {
              opacity: { duration: 5.5, repeat: Infinity, delay: token.delay, ease: "easeInOut" },
              y: { duration: 6.5, repeat: Infinity, delay: token.delay, ease: "easeInOut" },
              scale: { duration: 0.7, delay: token.delay * 0.25 },
            }
      }
      className="glass absolute rounded-2xl border border-white/65 px-4 py-2.5 dark:border-white/10"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-2 w-2 rounded-full bg-emerald animate-breathe" />
        <span className="font-mono text-sm font-bold tracking-tight text-foreground">
          {token.label}
        </span>
      </div>
      <p className="mt-0.5 text-[10px] font-medium text-muted-foreground">{token.meta}</p>
    </motion.div>
  );
}
