import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "framer-motion";
import { Loader2, Shield } from "lucide-react";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const BG = "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1920&q=80";

const formSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { login: setAuthToken } = useAuth();
  const { toast } = useToast();
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useLogin();

  function onSubmit(values: z.infer<typeof formSchema>) {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          setAuthToken(data.token);
          toast({ title: "Welcome back to the realm" });
          setLocation("/home");
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Authentication Failed", description: err.data?.error || "Could not log in." });
        },
      }
    );
  }

  return (
    <div className="min-h-screen w-full flex relative overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${BG})` }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050810]/97 via-[#050810]/90 to-[#050810]/60 md:to-[#050810]/30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(251,191,36,0.05)_0%,transparent_60%)]" />

      <div className="relative z-10 flex flex-col justify-center w-full md:w-[480px] lg:w-[540px] px-8 md:px-12 py-12">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center">
                <Shield className="h-5 w-5 text-gold" />
              </div>
              <div className="h-px flex-1 bg-gradient-to-r from-gold/30 to-transparent" />
            </div>
            <h1 className="text-5xl font-black font-heading leading-none mb-2"
              style={{
                background: "linear-gradient(135deg, #FBBF24 0%, #FDE68A 60%, #F59E0B 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 20px rgba(251,191,36,0.3))",
              }}>
              SITA RAM
            </h1>
            <p className="text-muted-foreground uppercase tracking-[0.35em] text-xs">Enter the Battlefield</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField control={form.control} name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70 text-xs uppercase tracking-wider">Email</FormLabel>
                    <FormControl>
                      <Input placeholder="warrior@realm.com"
                        className="bg-white/5 border-white/10 hover:border-white/20 focus-visible:border-gold/50 focus-visible:ring-0 focus-visible:shadow-[0_0_0_1px_rgba(251,191,36,0.3)] text-white placeholder:text-white/25 h-11 transition-all"
                        {...field} />
                    </FormControl>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />
              <FormField control={form.control} name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70 text-xs uppercase tracking-wider">Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••"
                        className="bg-white/5 border-white/10 hover:border-white/20 focus-visible:border-gold/50 focus-visible:ring-0 focus-visible:shadow-[0_0_0_1px_rgba(251,191,36,0.3)] text-white placeholder:text-white/25 h-11 transition-all"
                        {...field} />
                    </FormControl>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />

              <Button type="submit"
                className="w-full h-11 mt-2 font-heading font-semibold tracking-wider relative overflow-hidden group transition-all duration-300"
                style={{ background: "linear-gradient(135deg, #1d4ed8, #1e40af)", border: "1px solid rgba(59,130,246,0.4)" }}
                disabled={loginMutation.isPending}>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                {loginMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commence Journey"}
              </Button>
            </form>
          </Form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/8" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-transparent px-3 text-white/30 tracking-widest">or</span>
            </div>
          </div>

          <Button type="button" onClick={() => { setIsLoadingGoogle(true); window.location.href = "/api/auth/google"; }}
            disabled={isLoadingGoogle}
            className="w-full h-11 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-white font-medium transition-all">
            {isLoadingGoogle ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : (
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            )}
            Continue with Google
          </Button>

          <p className="text-center text-sm text-white/30 mt-8">
            A new soul?{" "}
            <Link href="/register" className="text-gold/80 hover:text-gold transition-colors">
              Register here
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
