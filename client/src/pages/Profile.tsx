import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserCircle2, Save } from "lucide-react";
import { apiGet, apiPut } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import type { UserProfile } from "@shared/types";

const EMPTY_PROFILE_FORM: Omit<UserProfile, "id" | "createdAt" | "updatedAt"> = {
  clerkUserId: null,
  fullName: "",
  mobile: "",
  email: "",
  avatarUrl: "",
  dateOfBirth: "",
  bloodGroup: "",
  allergies: "",
  medicalConditions: "",
  medications: "",
  emergencyNotes: "",
};

export default function Profile() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["profile"],
    queryFn: () => apiGet("/profile"),
  });

  const [formData, setFormData] = useState<Omit<UserProfile, "id" | "createdAt" | "updatedAt">>(EMPTY_PROFILE_FORM);

  useEffect(() => {
    if (!profile) return;
    setFormData({
      clerkUserId: profile.clerkUserId,
      fullName: profile.fullName,
      mobile: profile.mobile,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
      dateOfBirth: profile.dateOfBirth,
      bloodGroup: profile.bloodGroup,
      allergies: profile.allergies,
      medicalConditions: profile.medicalConditions,
      medications: profile.medications,
      emergencyNotes: profile.emergencyNotes,
    });
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: () => apiPut<UserProfile>("/profile", formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  const initials = (formData.fullName || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <UserCircle2 className="h-6 w-6 text-cyan" />
        <div>
          <h1 className="text-lg font-bold tracking-widest uppercase text-white">Profile</h1>
          <p className="text-[0.6rem] tracking-widest text-muted uppercase">Personal and medical information</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Identity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              {formData.avatarUrl ? (
                <img src={formData.avatarUrl} alt="profile" className="h-16 w-16 rounded-full object-cover border border-cyan/30" />
              ) : (
                <div className="h-16 w-16 rounded-full bg-cyan/10 border border-cyan/30 flex items-center justify-center text-cyan font-bold text-lg">
                  {initials}
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-white">{formData.fullName || "Unknown User"}</p>
                <p className="text-xs text-muted">{formData.mobile || "No mobile"}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Avatar URL</Label>
              <Input value={formData.avatarUrl} onChange={(e) => setFormData((p) => ({ ...p, avatarUrl: e.target.value }))} placeholder="https://..." />
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Full Name</Label>
                  <Input value={formData.fullName} onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Mobile</Label>
                  <Input value={formData.mobile} onChange={(e) => setFormData((p) => ({ ...p, mobile: e.target.value }))} placeholder="+91..." />
                </div>
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Email</Label>
                  <Input value={formData.email} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Date of Birth</Label>
                  <Input type="date" value={formData.dateOfBirth} onChange={(e) => setFormData((p) => ({ ...p, dateOfBirth: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Blood Group</Label>
                  <Input value={formData.bloodGroup} onChange={(e) => setFormData((p) => ({ ...p, bloodGroup: e.target.value }))} placeholder="O+, A-, ..." />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Allergies</Label>
                  <Input value={formData.allergies} onChange={(e) => setFormData((p) => ({ ...p, allergies: e.target.value }))} placeholder="Peanuts, Penicillin, ..." />
                </div>
                <div className="space-y-2">
                  <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Medical Conditions</Label>
                  <Input value={formData.medicalConditions} onChange={(e) => setFormData((p) => ({ ...p, medicalConditions: e.target.value }))} placeholder="Diabetes, Asthma, ..." />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Current Medications</Label>
                <Input value={formData.medications} onChange={(e) => setFormData((p) => ({ ...p, medications: e.target.value }))} placeholder="Medication list" />
              </div>

              <div className="space-y-2">
                <Label className="text-[0.65rem] tracking-widest text-muted uppercase">Emergency Notes</Label>
                <Input value={formData.emergencyNotes} onChange={(e) => setFormData((p) => ({ ...p, emergencyNotes: e.target.value }))} placeholder="Any critical notes for responders" />
              </div>

              <Button type="submit" className="w-full md:w-auto" disabled={saveMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {saveMutation.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
