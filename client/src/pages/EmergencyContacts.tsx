import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiDelete } from "../lib/api";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Phone, ShieldAlert, Plus, User, Heart, Trash2 } from "lucide-react";
import type { Contact } from "@shared/types";

export default function EmergencyContacts() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", phone: "+91 ", relation: "" });
  const [error, setError] = useState<string | null>(null);

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["contacts"],
    queryFn: () => apiGet("/contacts"),
  });

  const addContactMutation = useMutation({
    mutationFn: (newContact: Omit<Contact, "id" | "createdAt">) =>
      apiPost<Contact>("/contacts", newContact),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setIsOpen(false);
      setFormData({ name: "", phone: "+91 ", relation: "" });
      setError(null);
    },
    onError: (err: any) => {
      setError(err.message || "Failed to add contact. Please check the format.");
    }
  });

  const deleteContactMutation = useMutation({
    mutationFn: (id: number) => apiDelete(`/contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });

  const personalContacts = contacts.filter(c => !c.isPrimary);
  const contactLimitReached = personalContacts.length >= 5;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contactLimitReached) {
      setError("Maximum limit of 5 personal contacts reached.");
      return;
    }
    setError(null);
    addContactMutation.mutate({
      ...formData,
      isPrimary: false, // new user contacts aren't primary dispatch by default
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-6 w-6 text-cyan" />
          <div>
            <h1 className="text-lg font-bold tracking-widest uppercase text-white">Emergency Services</h1>
            <p className="text-[0.6rem] tracking-widest text-muted uppercase">Official Rapid Response Network</p>
          </div>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="h-10 text-xs" disabled={contactLimitReached}>
              <Plus className="h-4 w-4 mr-2" />
              {contactLimitReached ? "Limit Reached (5/5)" : "Add Contact"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-[#0a0c10] border-cyan/20">
            <DialogHeader>
              <DialogTitle className="text-cyan tracking-widest uppercase">Add Personal Contact</DialogTitle>
            </DialogHeader>
            <div className="text-[0.6rem] text-muted uppercase tracking-widest mb-2">
              Limit: {personalContacts.length} / 5 Contacts
            </div>
            {error && <div className="text-xs text-crimson mb-4">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="text-xs text-muted uppercase tracking-widest">Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <Input 
                    required
                    className="pl-9 bg-black/50 border-white/10" 
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted uppercase tracking-widest">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <Input 
                    required
                    className="pl-9 bg-black/50 border-white/10" 
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted uppercase tracking-widest">Relation</Label>
                <div className="relative">
                  <Heart className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <Input 
                    required
                    className="pl-9 bg-black/50 border-white/10" 
                    placeholder="Parent, Sibling, Friend"
                    value={formData.relation}
                    onChange={(e) => setFormData({ ...formData, relation: e.target.value })}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full mt-4" disabled={addContactMutation.isPending}>
                Save Contact
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Info Banner */}
      <div className="bg-cyan/10 border border-cyan/20 p-4 rounded-lg flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-cyan shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-cyan tracking-widest uppercase mb-1">Pre-configured Emergency Network</p>
          <p className="text-xs text-cyan/80">These official emergency service numbers are hardcoded into the RAKSHAK system for immediate dispatch during an SOS event. You may add your own personal emergency contacts above.</p>
        </div>
      </div>

      {/* Contact Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contacts.map((contact) => (
          <Card key={contact.id} className="relative overflow-hidden border-cyan/20">
            {contact.isPrimary && (
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
              </div>
            )}
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-crimson/10 border border-crimson/20 flex items-center justify-center">
                    <span className="text-sm font-bold text-crimson">{contact.name.charAt(0)}</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold tracking-wider text-white uppercase">{contact.name}</h3>
                    <p className="text-[0.6rem] tracking-widest text-muted uppercase">{contact.relation}</p>
                  </div>
                </div>
                {!contact.isPrimary && (
                  <button 
                    onClick={() => deleteContactMutation.mutate(contact.id)}
                    className="p-2 text-muted hover:text-crimson transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Phone className="h-3 w-3 text-cyan" />
                <span className="text-lg font-bold tracking-wider text-white">{contact.phone}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
