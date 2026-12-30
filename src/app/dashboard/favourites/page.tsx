"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, Plus, Trash2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { Favourite } from "@/types";
import { CITIES } from "@/constants/geo";
import { cityDisplay } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/card";
import { Select, Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast-store";
import { useState } from "react";

export default function FavouritesPage() {
  const qc = useQueryClient();
  const [city, setCity] = useState(CITIES[0].name);
  const [note, setNote] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["favourites"],
    queryFn: () => api.get<Favourite[]>("/users/me/favourites"),
  });

  const add = useMutation({
    mutationFn: () => {
      const meta = CITIES.find((c) => c.name === city);
      return api.post("/users/me/favourites", { city, state: meta?.state ?? "", note: note || null });
    },
    onSuccess: () => {
      toast.success("Added to favourites");
      setNote("");
      qc.invalidateQueries({ queryKey: ["favourites"] });
    },
    onError: (err) => toast.error("Could not add", err instanceof Error ? err.message : undefined),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/favourites/${id}`),
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["favourites"] });
    },
    onError: (err) => toast.error("Could not remove", err instanceof Error ? err.message : undefined),
  });

  const favourites = data ?? [];

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h2 text-ink">Favourite destinations</h1>
        <p className="muted mt-1 text-body">Cities you keep coming back to, one tap from a fresh search.</p>
      </div>

      {isLoading && <CardSkeleton />}
      {isError && <ErrorState message="Could not load favourites." onRetry={() => refetch()} />}
      {!isLoading && !isError && favourites.length === 0 && (
        <EmptyState icon={<Heart className="h-6 w-6" />} title="No favourites yet" description="Pin the cities you keep returning to — one tap to search every travel mode." />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {favourites.map((f) => (
          <Card key={f.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={f.city} size="md" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-body font-bold text-ink">
                  <Heart className="h-4 w-4 shrink-0 fill-meel-rose text-meel-rose" />
                  <span className="truncate">{cityDisplay(f.city)}</span>
                </p>
                <p className="truncate text-small text-ink-soft">{f.state}{f.note ? ` · ${f.note}` : ""}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Link href={`/search/bus?from=&to=${encodeURIComponent(f.city)}`} aria-label={`Search trips to ${f.city}`}>
                <Button size="sm" variant="ghost">Go <ArrowRight className="h-3.5 w-3.5" /></Button>
              </Link>
              <Button size="sm" variant="ghost" className="!text-meel-rose hover:!bg-meel-roseSoft" onClick={() => remove.mutate(f.id)} aria-label={`Remove ${f.city}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card padded>
        <CardHeader title="Add a destination" subtitle="Quick access to your favourite routes" />
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
          <Select label="City" value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
          </Select>
          <Input label="Note (optional)" placeholder="Coffee estates in winter" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex items-end">
            <Button variant="pri" onClick={() => add.mutate()} loading={add.isPending}><Plus className="h-4 w-4" /> Add</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
