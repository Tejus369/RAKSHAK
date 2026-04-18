import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Phone, ShieldCheck } from "lucide-react";
import { apiPut } from "../lib/api";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import type { UserProfile } from "@shared/types";

export default function ProfileSetup(props: { defaultName: string; defaultEmail: string; onComplete: () => void }) {
  const { defaultName, defaultEmail, onComplete } = props;
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState(defaultName || "");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState<string | null>(null);

  const normalizedMobile = useMemo(() => {
    const digits = mobile.replace(/\D/g, "");
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
    return mobile;
  }, [mobile]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiPut<UserProfile>("/profile", {
        fullName: fullName.trim(),
        mobile: normalizedMobile,
        email: defaultEmail,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      onComplete();
    },
    onError: (err: any) => {
      setError(err?.message || "Failed to save profile details");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter a valid name.");
      return;
    }

    if (!/^\+?[1-9]\d{7,14}$/.test(normalizedMobile)) {
      setError("Please enter a valid mobile number.");
      return;
    }

    saveMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 crt-overlay">
      <Card className="w-full max-w-lg border-white/10 bg-[#0a0c10]/90 backdrop-blur-md shadow-2xl">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-cyan to-transparent opacity-50" />
        <CardContent className="p-8">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <ShieldCheck className="h-6 w-6 text-cyan" />
              <h1 className="text-lg font-bold tracking-widest uppercase text-white">Complete Your Profile</h1>
            </div>
            <p className="text-xs tracking-widest uppercase text-muted">
              Name and mobile number are required before accessing permissions and dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-crimson/30 bg-crimson/10 px-3 py-2 text-xs text-crimson">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <Input
                  className="pl-9 bg-black/50 border-white/10 text-white focus:border-cyan/50"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Mobile Number</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <Input
                  className="pl-9 bg-black/50 border-white/10 text-white focus:border-cyan/50"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Continue"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
