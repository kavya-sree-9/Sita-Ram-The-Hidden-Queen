import { Button } from "@/components/ui/button";
import { getGetMyRoleQueryKey, useGetMyRole } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useParams } from "wouter";

export default function RoleReveal() {
  const { matchId } = useParams();
  const [, setLocation] = useLocation();

  const { data: roleData, isLoading } = useGetMyRole(matchId!, {
    query: { queryKey: getGetMyRoleQueryKey(matchId!), enabled: !!matchId },
  });

  useEffect(() => {
    if (!roleData)  return;{
      const timer = setTimeout(() => {
        setLocation(`/game/${matchId}`);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [roleData, matchId, setLocation]);

  if (isLoading || !roleData) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const isRama = roleData.team === "RAMA";
  const themeColor = isRama ? "text-rama" : "text-lanka";
  const glowClass = isRama ? "bg-rama-glow" : "bg-lanka-glow";

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background overflow-hidden relative">
      <div className={`absolute inset-0 opacity-20 ${isRama ? 'bg-[radial-gradient(circle,rgba(37,99,235,0.4)_0%,transparent_70%)]' : 'bg-[radial-gradient(circle,rgba(220,38,38,0.4)_0%,transparent_70%)]'}`} />

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="z-10 text-center flex flex-col items-center p-8"
      >
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="uppercase tracking-[0.5em] text-sm text-muted-foreground mb-4"
        >
          Your Destiny
        </motion.p>

        <motion.div
          className={`w-48 h-64 border-2 rounded-xl mb-8 flex items-center justify-center ${glowClass} bg-card/80 backdrop-blur`}
          initial={{ rotateY: 90 }}
          animate={{ rotateY: 0 }}
          transition={{ delay: 1, duration: 1, type: "spring" }}
        >
          <div className="text-center p-4">
            <h2 className={`text-3xl font-black font-heading ${themeColor} mb-2`}>{roleData.role}</h2>
            <p className="text-xs uppercase tracking-widest text-white/70 border-t border-white/20 pt-2">
              Team {roleData.team}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          className="max-w-md text-center"
        >
          <h3 className="text-xl font-heading text-gold mb-2">{roleData.ability || "No active ability"}</h3>
          <p className="text-muted-foreground">Uses remaining: <span className="text-white font-bold">{roleData.usesLeft}</span></p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 4 }}
          className="mt-12"
        >
          <Button
            onClick={() => setLocation(`/game/${matchId}`)}
            className={`w-48 ${isRama ? 'bg-primary hover:bg-primary/80' : 'bg-destructive hover:bg-destructive/80'}`}
          >
            Enter Battlefield
          </Button>
          <p className="text-xs text-muted-foreground mt-4 animate-pulse">Entering automatically...</p>
        </motion.div>
      </motion.div>
    </div>
  );
}
