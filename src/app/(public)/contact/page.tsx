"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Phone, MapPin, Clock, Send } from "lucide-react";
import { api } from "@/lib/api-client";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast-store";
import { useAuthStore } from "@/store/auth-store";

const schema = z.object({
  name: z.string().min(2, "Tell us your name"),
  email: z.string().email("Enter a valid email"),
  subject: z.string().min(4, "Add a short subject"),
  category: z.enum(["BUS", "TRAIN", "FLIGHT", "RIDE", "PAYMENT", "ACCOUNT", "OTHER"]).default("OTHER"),
  message: z.string().min(20, "A few more details help us help you (min 20 chars)"),
});

export default function ContactPage() {
  const user = useAuthStore((s) => s.user);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "", subject: "", category: "OTHER", message: "" },
  });

  async function onSubmit(v: z.infer<typeof schema>) {
    try {
      await api.post("/contact", v);
      toast.success("Message sent 💌", "Our support team replies within 24 hours.");
      form.reset({ ...v, subject: "", message: "" });
    } catch (err) {
      toast.error("Could not send", err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <div className="container-app max-w-4xl py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Contact us</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
        Booking trouble, refund questions, partnership ideas — real humans read every message, 24×7.
      </p>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_280px]">
        <Card>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Your name" error={form.formState.errors.name?.message} {...form.register("name")} />
              <Input label="Email" type="email" error={form.formState.errors.email?.message} {...form.register("email")} />
            </div>
            <Input label="Subject" placeholder="e.g. Refund not received for TB-XXXXXXXX" error={form.formState.errors.subject?.message} {...form.register("subject")} />
            <Select label="Category" {...form.register("category")}>
              <option value="BUS">Bus booking</option>
              <option value="TRAIN">Train booking</option>
              <option value="FLIGHT">Flight booking</option>
              <option value="RIDE">Carpool / ride</option>
              <option value="PAYMENT">Payment & refunds</option>
              <option value="ACCOUNT">Account</option>
              <option value="OTHER">Something else</option>
            </Select>
            <Textarea label="How can we help?" placeholder="Share your booking reference and what happened…" rows={5} error={form.formState.errors.message?.message} {...form.register("message")} />
            <Button type="submit" loading={form.formState.isSubmitting}>
              <Send className="h-4 w-4" /> Send message
            </Button>
          </form>
        </Card>

        <div className="space-y-3.5">
          <Card className="flex gap-3 p-4">
            <Phone className="h-5 w-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">24×7 helpline</p>
              <p className="text-xs text-slate-500">+91 80-4000-1234</p>
            </div>
          </Card>
          <Card className="flex gap-3 p-4">
            <Mail className="h-5 w-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">Email</p>
              <p className="text-xs text-slate-500">care@travelsaver.example</p>
            </div>
          </Card>
          <Card className="flex gap-3 p-4">
            <MapPin className="h-5 w-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">Office</p>
              <p className="text-xs text-slate-500">Koramangala, Bengaluru 560034</p>
            </div>
          </Card>
          <Card className="flex gap-3 p-4">
            <Clock className="h-5 w-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">Response time</p>
              <p className="text-xs text-slate-500">Under 24 hours, usually much faster</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
