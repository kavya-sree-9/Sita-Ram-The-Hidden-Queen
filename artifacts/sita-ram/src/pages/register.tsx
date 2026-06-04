import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "framer-motion";
import { Loader2, Flame } from "lucide-react";
import { useRegister } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const BG = "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1920&q=80";

const formSchema = z.object({
  username: z.string().min(2, "Username must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

export default function Register() {
  const [, setLocation] = useLocation();
  const { login: setAuthToken } = useAuth();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: "", email: "", password: "", confirmPassword: "" },
  });

  const registerMutation = useRegister();

  function onSubmit(values: z.infer<typeof formSchema>) {
    registerMutation.mutate(
      { data: { username: values.username, email: values.email, password: values.password } },
      {
        onSuccess: (data) => {
          setAuthToken(data.token);
          toast({ title: "Your soul has joined the realm" });
          setLocation("/home");
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Registration Failed", description: err.data?.error || "Could not register." });
        },
      }
    );
  }

  return (
    <div className="min-h-screen w-full flex relative overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${BG})` }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050810]/97 via-[#050810]/90 to-[#050810]/60 md:to-[#050810]/30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(220,38,38,0.05)_0%,transparent_60%)]" />

      <div className="relative z-10 flex flex-col justify-center w-full md:w-[480px] lg:w-[540px] px-8 md:px-12 py-12">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                <Flame className="h-5 w-5 text-red-400" />
              </div>
              <div className="h-px flex-1 bg-gradient-to-r from-red-500/30 to-transparent" />
            </div>
            <h1 className="text-4xl font-black font-heading leading-none mb-2"
              style={{
                background: "linear-gradient(135deg, #f87171 0%, #fca5a5 50%, #ef4444 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 15px rgba(239,68,68,0.3))",
              }}>
              Forge Your Legend
            </h1>
            <p className="text-muted-foreground uppercase tracking-[0.35em] text-xs">Join the Battle</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {[
                { name: "username" as const, label: "Warrior Name", placeholder: "Arjuna", type: "text" },
                { name: "email" as const, label: "Email", placeholder: "warrior@realm.com", type: "email" },
                { name: "password" as const, label: "Password", placeholder: "••••••••", type: "password" },
                { name: "confirmPassword" as const, label: "Confirm Password", placeholder: "••••••••", type: "password" },
              ].map(({ name, label, placeholder, type }) => (
                <FormField key={name} control={form.control} name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/70 text-xs uppercase tracking-wider">{label}</FormLabel>
                      <FormControl>
                        <Input type={type} placeholder={placeholder}
                          className="bg-white/5 border-white/10 hover:border-white/20 focus-visible:border-red-400/50 focus-visible:ring-0 focus-visible:shadow-[0_0_0_1px_rgba(239,68,68,0.25)] text-white placeholder:text-white/25 h-11 transition-all"
                          {...field} />
                      </FormControl>
                      <FormMessage className="text-red-400 text-xs" />
                    </FormItem>
                  )}
                />
              ))}

              <Button type="submit"
                className="w-full h-11 mt-2 font-heading font-semibold tracking-wider relative overflow-hidden group transition-all duration-300"
                style={{ background: "linear-gradient(135deg, #dc2626, #b91c1c)", border: "1px solid rgba(239,68,68,0.4)" }}
                disabled={registerMutation.isPending}>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                {registerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Register Soul"}
              </Button>
            </form>
          </Form>

          <p className="text-center text-sm text-white/30 mt-8">
            Already known to the gods?{" "}
            <Link href="/login" className="text-gold/80 hover:text-gold transition-colors">
              Login here
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
