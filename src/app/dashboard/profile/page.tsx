"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, MailCheck, MailWarning, Phone, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import type { User } from "@/types";
import { useAuthStore } from "@/store/auth-store";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { prettyDate } from "@/lib/format";

const schema = z.object({
  name: z.string().min(2, "Name is too short").max(80),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, "Use +91 followed by 10 digits"),
});

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? "", phone: user?.phone ?? "" },
  });

  const save = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => api.patch<{ user: User }>("/users/me", v),
    onSuccess: (data) => {
      setUser(data.user);
      qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Profile updated");
    },
    onError: (err) => toast.error("Could not save", err instanceof Error ? err.message : undefined),
  });

  const upload = useMutation({
    mutationFn: (dataUrl: string) => api.post<{ avatarUrl: string }>("/users/me/avatar", { dataUrl }),
    onSuccess: (data) => {
      setUser({ ...(user as User), avatarUrl: data.avatarUrl });
      toast.success("Profile picture updated");
    },
    onError: (err) => toast.error("Upload failed", err instanceof Error ? err.message : undefined),
  });

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      toast.error("Image too large", "Maximum 512 KB.");
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      upload.mutate(reader.result as string, { onSettled: () => setUploading(false) });
    };
    reader.readAsDataURL(file);
  }

  if (!user) return null;

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h2 text-ink">Profile</h1>
        <p className="muted mt-1 text-body">Your details as they appear on tickets and to drivers.</p>
      </div>

      {/* Avatar + identity */}
      <Card className="flex flex-col items-center gap-4 p-5 sm:flex-row">
        <div className="relative">
          <Avatar name={user.name} src={user.avatarUrl} size="xl" />
          <button
            onClick={() => fileRef.current?.click()}
            aria-label="Upload profile picture"
            className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-pill bg-honey-400 text-ink shadow-card transition-transform hover:scale-110"
          >
            <Camera className="h-4 w-4" />
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFileChange} />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <p className="text-h3 text-ink">{user.name}</p>
          <p className="muted text-body">{user.email}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Badge variant={user.emailVerified ? "success" : "warning"}>
              {user.emailVerified ? <MailCheck className="h-3 w-3" /> : <MailWarning className="h-3 w-3" />}
              Email {user.emailVerified ? "verified" : "unverified"}
            </Badge>
            <Badge variant={user.phoneVerified ? "success" : "warning"}>
              <Phone className="h-3 w-3" /> Phone {user.phoneVerified ? "verified" : "unverified"}
            </Badge>
            <Badge variant="info">
              <ShieldCheck className="h-3 w-3" /> Member since <span className="num">{prettyDate(user.createdAt.slice(0, 10))}</span>
            </Badge>
          </div>
        </div>
        {uploading && <span className="h-5 w-5 animate-spin rounded-pill border-2 border-stone-dark border-t-honey-500" />}
      </Card>

      {/* Edit form */}
      <Card padded>
        <CardHeader title="Personal information" subtitle="Used on tickets and for driver contact" />
        <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input label="Full name" error={form.formState.errors.name?.message} {...form.register("name")} />
          <Input
            label="Mobile number"
            hint="Changing your number requires re-verification before ride actions"
            error={form.formState.errors.phone?.message}
            {...form.register("phone")}
          />
          <div>
            <span className="mfield-label">Email</span>
            <input className="mfield bg-paper-deep" value={user.email} disabled aria-label="Email address (contact support to change)" />
            <p className="mt-1 text-tiny text-ink-faint">Email changes are handled by support to protect your bookings.</p>
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="pri" loading={save.isPending}>Save changes</Button>
          </div>
        </form>
      </Card>

      <Card padded>
        <CardHeader title="Verification status" subtitle="Verified contacts unlock the full carpool experience" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-field border border-stone-line p-3.5">
            <p className="text-body font-bold text-ink">Email verification</p>
            <p className="mt-1 text-small leading-relaxed text-ink-soft">
              {user.emailVerified ? "✅ Verified — booking notifications enabled." : "Pending — verify from the link sent after registration."}
            </p>
          </div>
          <div className="rounded-field border border-stone-line p-3.5">
            <p className="text-body font-bold text-ink">Phone verification</p>
            <p className="mt-1 text-small leading-relaxed text-ink-soft">
              {user.phoneVerified ? "✅ Verified — you can publish rides and book carpools." : "Required before publishing rides or booking seats."}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
