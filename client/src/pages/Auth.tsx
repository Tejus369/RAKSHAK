import { useMemo, useState } from "react";
import { SignIn, SignUp } from "@clerk/clerk-react";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const clerkAppearance = useMemo(
    () => ({
      variables: {
        colorPrimary: "#00E5FF",
        colorBackground: "#0a0c10",
        colorText: "#E8EDF2",
        colorTextSecondary: "#94A3B8",
        colorDanger: "#FF003C",
        borderRadius: "0.6rem",
      },
      elements: {
        card: "bg-transparent shadow-none",
        rootBox: "w-full",
        formButtonPrimary: "bg-cyan text-black font-bold hover:bg-cyan/90",
        footerActionLink: "text-cyan",
        formFieldLabel: "text-[0.65rem] tracking-widest uppercase text-muted",
        formFieldInput: "bg-black/50 border-white/10 text-white focus:border-cyan/50",
        socialButtonsBlockButton: "bg-black/40 border-white/10 text-white hover:bg-black/60",
        dividerText: "text-muted",
        identityPreviewText: "text-white",
      },
    }),
    []
  );

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden crt-overlay">
      {/* Background aesthetic */}
      <div className="absolute inset-0 bg-grid-white/[0.02] bg-[length:30px_30px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header Logo */}
      <div className="flex items-center gap-3 mb-8 relative z-10 animate-fade-in">
        <div className="h-12 w-12 rounded-xl bg-cyan/10 border border-cyan/30 flex items-center justify-center shadow-[0_0_15px_rgba(0,255,255,0.15)]">
          <ShieldCheck className="h-7 w-7 text-cyan" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-widest uppercase text-white">Rakshak</h1>
          <p className="text-xs tracking-[0.2em] text-cyan uppercase font-bold">Secure Access Node</p>
        </div>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md relative z-10 border-white/10 bg-[#0a0c10]/90 backdrop-blur-md shadow-2xl">
        {/* Top security bar */}
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-cyan to-transparent opacity-50" />

        <CardContent className="p-8">
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold tracking-widest text-white uppercase mb-1">
              {isLogin ? "Authentication" : "Registration"}
            </h2>
            <p className="text-xs tracking-widest text-muted uppercase">
              {isLogin ? "Verify identity to access network" : "Initialize new security profile"}
            </p>
          </div>

          <div className="min-h-[420px]">
            {isLogin ? (
              <SignIn
                routing="virtual"
                signUpUrl="/"
                appearance={clerkAppearance}
              />
            ) : (
              <SignUp
                routing="virtual"
                signInUrl="/"
                appearance={clerkAppearance}
              />
            )}
          </div>

          <div className="mt-6 text-center border-t border-white/5 pt-6">
            <p className="text-xs text-muted">
              {isLogin ? "No active profile? " : "Already initialized? "}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-cyan font-bold hover:underline tracking-wider"
              >
                {isLogin ? "REGISTER" : "LOGIN"}
              </button>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Footer text */}
      <div className="mt-12 text-[0.55rem] tracking-[0.3em] text-muted/50 uppercase font-mono">
        RAKSHAK Protocol Node v1.0.4 • Encrypted Channel
      </div>
    </div>
  );
}
