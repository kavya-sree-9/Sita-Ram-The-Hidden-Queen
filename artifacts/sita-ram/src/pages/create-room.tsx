import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useCreateRoom } from "@workspace/api-client-react";
import { RoomInputMaxPlayers } from "@workspace/api-client-react/src/generated/api.schemas";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  roomName: z.string().min(2, "Realm name must be at least 2 characters"),
  maxPlayers: z.string(),
  password: z.string().optional(),
});

export default function CreateRoom() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createRoomMutation = useCreateRoom();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomName: "",
      maxPlayers: "10",
      password: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createRoomMutation.mutate(
      {
        data: {
          roomName: values.roomName,
          maxPlayers: parseInt(values.maxPlayers) as RoomInputMaxPlayers,
          password: values.password || null,
        },
      },
      {
        onSuccess: (room) => {
          toast({ title: "Realm Formed Successfully" });
          setLocation(`/lobby/${room.roomCode}`);
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Creation Failed",
            description: err.data?.error || "Could not construct the realm.",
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

        <Card className="bg-card/90 backdrop-blur border-gold/30 shadow-[0_0_30px_rgba(251,191,36,0.1)]">
          <CardHeader>
            <CardTitle className="text-3xl font-heading text-gold">Create Realm</CardTitle>
            <CardDescription className="uppercase tracking-widest text-xs">
              Forge a new battlefield
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="roomName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-primary-foreground">Realm Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Lanka's Gate"
                          className="bg-background/80 border-primary/30"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maxPlayers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-primary-foreground">Warrior Capacity</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background/80 border-primary/30 text-white">
                            <SelectValue placeholder="Select size" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-primary/30">
                          <SelectItem value="6">6 Players (Quick Skirmish)</SelectItem>
                          <SelectItem value="10">10 Players (Standard Battle)</SelectItem>
                          <SelectItem value="20">20 Players (Epic War)</SelectItem>
                          <SelectItem value="40">40 Players (Legion)</SelectItem>
                          <SelectItem value="50">50 Players (Mythic Clash)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-primary-foreground">Secret Seal (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Leave empty for public"
                          className="bg-background/80 border-primary/30"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-gold hover:bg-gold/80 text-background font-bold tracking-widest mt-4"
                  disabled={createRoomMutation.isPending}
                >
                  {createRoomMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Summon Realm"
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
