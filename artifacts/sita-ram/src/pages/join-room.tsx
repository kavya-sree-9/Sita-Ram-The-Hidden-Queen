import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useJoinRoom } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  code: z.string().length(6, "Code must be exactly 6 characters").toUpperCase(),
  password: z.string().optional(),
});

export default function JoinRoom() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const joinRoomMutation = useJoinRoom();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
      password: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    joinRoomMutation.mutate(
      {
        code: values.code,
        data: {
          password: values.password || null,
        },
      },
      {
        onSuccess: (room) => {
          toast({ title: "Entered Realm" });
          setLocation(`/lobby/${room.roomCode}`);
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Access Denied",
            description: err.data?.error || "Could not join the realm.",
          });
        },
      }
    );
  }

  return (
    <div className="min-h-screen w-full p-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          onClick={() => setLocation("/home")}
          className="mb-6 text-muted-foreground hover:text-white"
        >
          <ChevronLeft className="mr-2 h-4 w-4" /> Return
        </Button>

        <Card className="bg-card/90 backdrop-blur border-destructive/30 shadow-[0_0_30px_rgba(220,38,38,0.1)]">
          <CardHeader>
            <CardTitle className="text-3xl font-heading text-red-500">Join Battle</CardTitle>
            <CardDescription className="uppercase tracking-widest text-xs">
              Enter an existing realm
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-primary-foreground">Realm Code</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="ABCDEF"
                          className="bg-background/80 border-primary/30 font-mono text-center text-2xl uppercase tracking-[0.5em]"
                          maxLength={6}
                          {...field}
                          onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-primary-foreground">Secret Seal (If required)</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className="bg-background/80 border-primary/30 text-center"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-destructive hover:bg-destructive/80 text-white font-bold tracking-widest mt-4"
                  disabled={joinRoomMutation.isPending}
                >
                  {joinRoomMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Infiltrate Realm"
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
