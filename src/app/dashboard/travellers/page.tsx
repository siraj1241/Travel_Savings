"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { UserRound, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import type { SavedTraveller } from "@/types";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  age: z.coerce.number().int().min(1).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  idType: z.enum(["AADHAAR", "PASSPORT", "PAN", "DL"]),
  idNumber: z.string().max(24).optional(),
  phone: z.string().regex(/^\+91\d{10}$/).optional().or(z.literal("")),
});

export default function TravellersPage() {
  const qc = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<SavedTraveller | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["saved-travellers"],
    queryFn: () => api.get<SavedTraveller[]>("/users/me/saved-travellers"),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", age: undefined as unknown as number, gender: "MALE", idType: "AADHAAR", idNumber: "", phone: "" },
  });

  const add = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      api.post("/users/me/saved-travellers", { ...v, phone: v.phone || null, idNumber: v.idNumber || null }),
    onSuccess: () => {
      toast.success("Traveller saved");
      form.reset();
      qc.invalidateQueries({ queryKey: ["saved-travellers"] });
    },
    onError: (err) => toast.error("Could not save", err instanceof Error ? err.message : undefined),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/saved-travellers/${id}`),
    onSuccess: () => {
      toast.success("Traveller removed");
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["saved-travellers"] });
    },
    onError: (err) => toast.error("Could not remove", err instanceof Error ? err.message : undefined),
  });

  const travellers = data ?? [];

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h2 text-ink">Saved travellers</h1>
        <p className="muted mt-1 text-body">Fill passenger forms in one tap when booking.</p>
      </div>

      {isLoading && <CardSkeleton />}
      {isError && <ErrorState message="Could not load travellers." onRetry={() => refetch()} />}
      {!isLoading && !isError && travellers.length === 0 && (
        <EmptyState icon={<UserRound className="h-6 w-6" />} title="No saved travellers" description="Add frequent companions to speed through booking forms." />
      )}

      <div className="space-y-2.5">
        {travellers.map((t) => (
          <Card key={t.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={t.name} size="md" />
              <div className="min-w-0">
                <p className="truncate text-body font-bold text-ink">{t.name}</p>
                <p className="text-small text-ink-soft">
                  <span className="num">{t.age} yrs</span> · {t.gender.toLowerCase()}
                  {t.idType ? <> · {t.idType}</> : null}
                  {t.idNumber ? <> <span className="num">{t.idNumber}</span></> : null}
                </p>
              </div>
            </div>
            <Button size="sm" variant="ghost" className="!text-meel-rose hover:!bg-meel-roseSoft" onClick={() => setDeleteTarget(t)} aria-label={`Remove ${t.name}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>

      <Card padded>
        <CardHeader title="Add a traveller" subtitle="One tap fills passenger forms on booking pages" />
        <form onSubmit={form.handleSubmit((v) => add.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input label="Full name" error={form.formState.errors.name?.message} {...form.register("name")} />
          <Input label="Age" type="number" min={1} error={form.formState.errors.age?.message} {...form.register("age")} />
          <Select label="Gender" {...form.register("gender")}>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </Select>
          <Select label="ID type" {...form.register("idType")}>
            <option value="AADHAAR">Aadhaar</option>
            <option value="PASSPORT">Passport</option>
            <option value="PAN">PAN</option>
            <option value="DL">Driving licence</option>
          </Select>
          <Input label="ID number (optional)" {...form.register("idNumber")} />
          <Input label="Phone (optional)" placeholder="+919812345678" {...form.register("phone")} error={form.formState.errors.phone?.message as string | undefined} />
          <div className="sm:col-span-2">
            <Button type="submit" variant="pri" loading={add.isPending}><Plus className="h-4 w-4" /> Save traveller</Button>
          </div>
        </form>
      </Card>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Remove ${deleteTarget?.name ?? "traveller"}?`}
        description="They will no longer be auto-filled in booking forms. You can always add them again."
        confirmLabel="Remove"
        destructive
        loading={remove.isPending}
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
