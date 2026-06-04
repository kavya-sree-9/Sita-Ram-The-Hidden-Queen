import { useEffect, useState, useRef, useCallback } from "react";
import { useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, Send, Search, Zap, Swords, MessageSquare,
  BookOpen, User, Shield, Eye, Ghost, Crown, Skull,
} from "lucide-react";
import { useGetMatch, useGetClues, useGetMyRole } from "@workspace/api-client-react";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const BG =
  "https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=1920&q=80";

interface GamePlayer {
  userId: string;
  username: string;
  avatar: string | null;
  playerNumber: number;
}

interface Clue {
  id: string;
  clueText: string;
  clueType: "real" | "fake" | "divine" | "system";
  createdByUsername: string | null;
  createdAt: string;
}

interface Message {
  username: string;
  message: string;
  userId: string;
  timestamp: string;
  team?: string;
}

const ROLE_ICONS: Record<string, React.ReactNode> = {
  Rama: <Crown className="h-3 w-3" />,
  Hanuman: <Search className="h-3 w-3" />,
  Lakshmana: <Shield className="h-3 w-3" />,
  Scout: <Eye className="h-3 w-3" />,
  Warrior: <Swords className="h-3 w-3" />,
  Ravana: <Skull className="h-3 w-3" />,
  Sita: <Crown className="h-3 w-3" />,
  Maricha: <Ghost className="h-3 w-3" />,
  Indrajit: <Zap className="h-3 w-3" />,
  ShapeShifter: <Ghost className="h-3 w-3" />,
  DemonGuard: <Shield className="h-3 w-3" />,
};

export default function Game() {
  const { matchId } = useParams();
  const [, setLocation] = useLocation();
  const { user, token } = useAuth();
  const { socket, isConnected } = useSocket();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [players, setPlayers] = useState<GamePlayer[]>([]);
  const [localClues, setLocalClues] = useState<Clue[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [clueText, setClueText] = useState("");
  const [clueTab, setClueTab] = useState<"all" | "real" | "fake" | "system">("all");
  const [localTimeLeft, setLocalTimeLeft] = useState(600);
  const [localUsesLeft, setLocalUsesLeft] = useState(0);
  const [localGuessesLeft, setLocalGuessesLeft] = useState(3);
  const [isActing, setIsActing] = useState(false);
  const [roomCode, setRoomCode] = useState<string>("");
  const [matchEnded, setMatchEnded] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const joinedTeamChat = useRef(false);

  const { data: match, isLoading: isLoadingMatch } = useGetMatch(matchId!);
  const { data: roleData } = useGetMyRole(matchId!);
  const { data: cluesData } = useGetClues(matchId!);

  useEffect(() => {
    if (cluesData) setLocalClues(cluesData as Clue[]);
  }, [cluesData]);

  useEffect(() => {
    if (match) {
      setLocalTimeLeft(match.timeLeft);
      setLocalGuessesLeft(match.guessesLeft);
      if ((match as any).roomCode) setRoomCode((match as any).roomCode);
      if (match.status === "finished") setLocation(`/result/${matchId}`);
    }
  }, [match, matchId, setLocation]);

  useEffect(() => {
    if (roleData) setLocalUsesLeft(roleData.usesLeft);
  }, [roleData]);

  useEffect(() => {
    if (!matchId || !token || !match) return;
    fetch(`/api/matches/${matchId}/players`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setPlayers(data); })
      .catch(() => {});
  }, [matchId, token, match]);

  useEffect(() => {
    if (!socket || !isConnected || !roleData || !roomCode || joinedTeamChat.current) return;
    joinedTeamChat.current = true;
    socket.emit("joinTeamChat", { roomCode, matchId, token });
  }, [socket, isConnected, roleData, roomCode, matchId, token]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleTeamMessage = (data: Message) => {
      setMessages((prev) => [...prev, data]);
    };

    const handleTimerUpdate = (data: { timeLeft: number }) => {
      setLocalTimeLeft(data.timeLeft);
      if (data.timeLeft <= 0 && !matchEnded) {
        setMatchEnded(true);
        setTimeout(() => setLocation(`/result/${matchId}`), 2000);
      }
    };

    const handleNewClue = (clue: Clue) => {
      setLocalClues((prev) => {
        if (prev.find((c) => c.id === clue.id)) return prev;
        return [...prev, clue];
      });
    };

    const handleMatchEnd = (data: { winner: string }) => {
      if (matchEnded) return;
      setMatchEnded(true);
      const winMsg = data.winner === "RAMA" ? "🏹 Team Rama Found Sita!" : "🌑 Team Lanka Wins!";
      toast({ title: winMsg, description: "The battle is over.", duration: 4000 });
      setTimeout(() => setLocation(`/result/${matchId}`), 2500);
    };

    socket.on("teamMessage", handleTeamMessage);
    socket.on("timerUpdate", handleTimerUpdate);
    socket.on("newClue", handleNewClue);
    socket.on("matchEnd", handleMatchEnd);

    return () => {
      socket.off("teamMessage", handleTeamMessage);
      socket.off("timerUpdate", handleTimerUpdate);
      socket.off("newClue", handleNewClue);
      socket.off("matchEnd", handleMatchEnd);
    };
  }, [socket, isConnected, matchId, matchEnded, setLocation, toast]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || !socket || !roleData || !roomCode) return;
    socket.emit("teamMessage", {
      roomCode,
      message: chatInput.trim(),
      team: roleData.team,
      token,
    });
    setChatInput("");
  }

  async function activatePower(textArg?: string) {
    if (!socket || !roleData || isActing || localUsesLeft <= 0) return;
    const role = roleData.role;
    if ((role === "Sita" || role === "Maricha") && !textArg?.trim()) {
      toast({ variant: "destructive", title: "Enter clue text first" });
      return;
    }
    const powerMap: Record<string, string> = {
      Rama: "divineVision",
      Sita: "prayer",
      Maricha: "fakeClue",
      Ravana: "shadowMask",
    };
    const power = powerMap[role];
    if (!power) return;

    setIsActing(true);
    socket.emit("usePower", { matchId, power, clueText: textArg, token });
    setLocalUsesLeft((prev) => Math.max(0, prev - 1));
    setClueText("");
    const msgs: Record<string, string> = {
      divineVision: "👁️ Divine Vision activated! A new clue has been revealed.",
      prayer: "🙏 Sita's prayer has been heard. A real clue added.",
      fakeClue: "🎭 False trail planted successfully.",
      shadowMask: "🌑 Shadow Mask cast — a real clue has been hidden.",
    };
    toast({ title: msgs[power] || "Power activated!" });
    setTimeout(() => setIsActing(false), 800);
  }

  async function investigatePlayer(targetUserId: string, targetUsername: string) {
    if (!token || localUsesLeft <= 0 || isActing) return;
    setIsActing(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/investigate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (res.ok) {
        setLocalUsesLeft((prev) => Math.max(0, prev - 1));
        const msgs: Record<string, string> = {
          suspicious: `🔴 ${targetUsername} is SUSPICIOUS — likely Team Lanka!`,
          not_suspicious: `🟢 ${targetUsername} seems loyal — likely Team Rama.`,
          blocked: `🛡️ Investigation BLOCKED by DemonGuard!`,
          altered: `⚡ Investigation ALTERED by Indrajit — result unreliable.`,
        };
        toast({
          title: "Investigation Complete",
          description: msgs[data.result] || data.result,
          duration: 7000,
        });
      } else {
        toast({ variant: "destructive", title: data.error || "Investigation failed" });
      }
    } finally {
      setIsActing(false);
    }
  }

  async function guessSita(targetUserId: string, targetUsername: string) {
    if (!token || localGuessesLeft <= 0 || isActing) return;
    if (!window.confirm(`Accuse ${targetUsername} of being Sita?`)) return;
    setIsActing(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (res.ok) {
        setLocalGuessesLeft(data.guessesLeft);
        toast({
          title: data.correct ? "🎉 SITA FOUND!" : data.message.includes("Shape") ? "🎭 " + data.message : "❌ " + data.message,
          description: data.correct ? "Team Rama wins! Redirecting..." : `${data.guessesLeft} guess(es) remaining.`,
          duration: 5000,
        });
        if (data.matchWinner) {
          setMatchEnded(true);
          setTimeout(() => setLocation(`/result/${matchId}`), 2500);
        }
      } else {
        toast({ variant: "destructive", title: data.error || "Guess failed" });
      }
    } finally {
      setIsActing(false);
    }
  }

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const isRama = roleData?.team === "RAMA";
  const teamHex = isRama ? "#60A5FA" : "#F87171";
  const teamGlowBg = isRama ? "rgba(37,99,235,0.18)" : "rgba(220,38,38,0.18)";

  const hasSinglePower = roleData ? ["Rama", "Ravana"].includes(roleData.role) : false;
  const hasTextPower = roleData ? ["Sita", "Maricha"].includes(roleData.role) : false;
  const hasTargetPower = roleData?.role === "Hanuman";
  const hasPower = hasSinglePower || hasTextPower || hasTargetPower;
  const canGuess = isRama && localGuessesLeft > 0;

  const filteredClues = localClues.filter((c) =>
    clueTab === "all"
      ? true
      : clueTab === "system"
      ? c.clueType === "system" || c.clueType === "divine"
      : c.clueType === clueTab
  );

  const clueCountsByTab = {
    real: localClues.filter((c) => c.clueType === "real").length,
    fake: localClues.filter((c) => c.clueType === "fake").length,
    system: localClues.filter((c) => c.clueType === "system" || c.clueType === "divine").length,
  };

  if (isLoadingMatch || !match || !roleData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#030610]">
        <div className="text-center space-y-4">
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full border-2 border-gold/20 animate-ping" />
            <Loader2 className="h-16 w-16 animate-spin text-gold/60" />
          </div>
          <p className="text-gold/50 text-xs uppercase tracking-[0.4em] animate-pulse">
            Entering the battlefield...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden relative select-none">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${BG})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#030610]/97 via-[#050a18]/93 to-[#030610]/98" />

      {/* ── TOP HUD ── */}
      <header className="relative z-20 flex items-center justify-between px-4 h-14 shrink-0 border-b border-white/[0.06] bg-black/50 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-bold uppercase tracking-wider"
            style={{ background: teamGlowBg, border: `1px solid ${teamHex}35`, color: teamHex }}
          >
            {ROLE_ICONS[roleData.role]}
            {roleData.role}
          </div>
          <div className="px-2.5 py-1.5 rounded-lg text-[10px] font-heading uppercase tracking-widest bg-white/5 border border-white/8 text-white/45">
            Team {roleData.team}
          </div>
        </div>

        <div className="text-center">
          <div
            className={`text-2xl font-mono font-black tabular-nums transition-all duration-500 ${
              localTimeLeft < 60
                ? "text-red-400 animate-pulse scale-110"
                : localTimeLeft < 180
                ? "text-orange-400"
                : localTimeLeft < 300
                ? "text-yellow-400"
                : "text-gold"
            }`}
          >
            {formatTime(localTimeLeft)}
          </div>
          <p className="text-[9px] text-white/20 uppercase tracking-widest">remaining</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-[9px] text-white/25 uppercase tracking-widest mb-0.5">Guesses</p>
            <p
              className={`text-xl font-black font-mono leading-none ${
                localGuessesLeft === 1 ? "text-red-400" : localGuessesLeft === 0 ? "text-white/20" : "text-white"
              }`}
            >
              {localGuessesLeft}
            </p>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="text-center">
            <p className="text-[9px] text-white/25 uppercase tracking-widest mb-0.5">Ability</p>
            <p
              className={`text-xl font-black font-mono leading-none ${
                localUsesLeft === 0 ? "text-white/20" : "text-gold"
              }`}
            >
              {localUsesLeft}
            </p>
          </div>
        </div>
      </header>

      {/* ── MAIN LAYOUT ── */}
      <div className="relative z-10 flex-1 flex gap-2 p-2 overflow-hidden min-h-0">

        {/* ── LEFT: Warriors List ── */}
        <aside className="w-[195px] shrink-0 flex flex-col rounded-xl border border-white/[0.07] bg-black/45 backdrop-blur-xl overflow-hidden">
          <div className="px-3 py-2.5 border-b border-white/[0.07] bg-black/20 shrink-0 flex items-center gap-2">
            <User className="h-3 w-3 text-white/35" />
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-white/40">
              Warriors
            </span>
            <span className="ml-auto text-[10px] text-white/25 font-mono">{players.length}</span>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1.5">
              {players.length === 0 && (
                <p className="text-xs text-white/20 text-center mt-6">Loading...</p>
              )}
              {players.map((p) => {
                const isSelf = p.userId === user?.id;
                return (
                  <div
                    key={p.userId}
                    className={`p-2 rounded-xl border transition-all ${
                      isSelf
                        ? "bg-white/[0.06] border-gold/20"
                        : "bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.05] hover:border-white/10"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Avatar className="h-7 w-7 shrink-0 ring-1" style={{ "--tw-ring-color": isSelf ? teamHex + "50" : "transparent" } as any}>
                        <AvatarImage src={p.avatar || undefined} />
                        <AvatarFallback
                          className="text-[10px] font-heading font-bold"
                          style={{ background: teamGlowBg, color: teamHex }}
                        >
                          {p.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-white/90 truncate leading-none">{p.username}</p>
                        <p className="text-[9px] text-white/25 mt-0.5">Player #{p.playerNumber}</p>
                      </div>
                    </div>

                    {isSelf ? (
                      <p className="text-[9px] text-center" style={{ color: teamHex + "80" }}>you</p>
                    ) : (
                      <div className="flex gap-1 mt-1">
                        {hasTargetPower && localUsesLeft > 0 && (
                          <button
                            onClick={() => investigatePlayer(p.userId, p.username)}
                            disabled={isActing}
                            className="flex-1 flex items-center justify-center gap-1 h-6 rounded-lg text-[10px] font-medium transition-all disabled:opacity-40 hover:scale-105"
                            style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.25)", color: "#93C5FD" }}
                          >
                            <Search className="h-2.5 w-2.5" />
                            Probe
                          </button>
                        )}
                        {canGuess && (
                          <button
                            onClick={() => guessSita(p.userId, p.username)}
                            disabled={isActing}
                            className="flex-1 flex items-center justify-center gap-1 h-6 rounded-lg text-[10px] font-medium transition-all disabled:opacity-40 hover:scale-105"
                            style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.25)", color: "#FCA5A5" }}
                          >
                            <Swords className="h-2.5 w-2.5" />
                            Accuse
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </aside>

        {/* ── CENTER: Clue Board + Power Actions ── */}
        <div className="flex-1 flex flex-col gap-2 min-w-0 overflow-hidden">

          {/* Clue Board */}
          <div className="flex-1 flex flex-col rounded-xl border border-white/[0.07] bg-black/45 backdrop-blur-xl overflow-hidden min-h-0">
            <div className="px-3 py-2.5 border-b border-white/[0.07] bg-black/20 shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-3 w-3 text-white/35" />
                <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-white/40">
                  Clue Board
                </span>
                <span className="text-[10px] font-mono text-gold/50">{localClues.length}</span>
              </div>
              <div className="flex gap-0.5">
                {(["all", "real", "fake", "system"] as const).map((tab) => {
                  const count = tab === "all" ? localClues.length : clueCountsByTab[tab as keyof typeof clueCountsByTab];
                  const isActive = clueTab === tab;
                  const colors: Record<string, string> = {
                    all: "#fff",
                    real: "#60A5FA",
                    fake: "#F87171",
                    system: "#FCD34D",
                  };
                  return (
                    <button
                      key={tab}
                      onClick={() => setClueTab(tab)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wider font-medium transition-all ${
                        isActive ? "bg-white/10" : "hover:bg-white/5 opacity-40"
                      }`}
                      style={{ color: isActive ? colors[tab] : "#fff" }}
                    >
                      {tab} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            <ScrollArea className="flex-1 p-3">
              {filteredClues.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 opacity-30">
                  <BookOpen className="h-8 w-8 mb-2" />
                  <p className="text-xs">
                    {clueTab === "all" ? "No clues discovered yet..." : `No ${clueTab} clues yet.`}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
                  <AnimatePresence>
                    {filteredClues.map((c) => {
                      const cfg = {
                        real: { border: "rgba(96,165,250,0.3)", bg: "rgba(30,58,138,0.35)", text: "#93C5FD", dot: "#60A5FA", label: "REAL" },
                        fake: { border: "rgba(248,113,113,0.3)", bg: "rgba(127,29,29,0.35)", text: "#FCA5A5", dot: "#F87171", label: "FAKE" },
                        divine: { border: "rgba(252,211,77,0.3)", bg: "rgba(120,53,15,0.35)", text: "#FDE68A", dot: "#FCD34D", label: "DIVINE" },
                        system: { border: "rgba(255,255,255,0.15)", bg: "rgba(255,255,255,0.04)", text: "#CBD5E1", dot: "#94A3B8", label: "SYSTEM" },
                      }[c.clueType] || { border: "rgba(255,255,255,0.1)", bg: "rgba(255,255,255,0.04)", text: "#CBD5E1", dot: "#94A3B8", label: "?" };

                      return (
                        <motion.div
                          key={c.id}
                          initial={{ opacity: 0, y: 12, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.3 }}
                          className="p-3 rounded-xl relative overflow-hidden"
                          style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
                        >
                          <div className="flex items-start gap-2">
                            <div
                              className="h-1.5 w-1.5 rounded-full shrink-0 mt-1.5"
                              style={{ background: cfg.dot }}
                            />
                            <p className="text-xs leading-relaxed" style={{ color: cfg.text }}>
                              {c.clueText}
                            </p>
                          </div>
                          <div className="flex items-center justify-between mt-2 pl-3.5">
                            <span
                              className="text-[9px] uppercase tracking-wider font-bold opacity-50"
                              style={{ color: cfg.dot }}
                            >
                              {cfg.label}
                            </span>
                            {c.createdByUsername && (
                              <span className="text-[9px] text-white/25 truncate max-w-[80px]">
                                — {c.createdByUsername}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Power Action Panel */}
          {hasPower && (
            <div
              className="shrink-0 rounded-xl border bg-black/45 backdrop-blur-xl p-3"
              style={{
                borderColor: localUsesLeft > 0 ? `${teamHex}25` : "rgba(255,255,255,0.05)",
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Zap className={`h-3.5 w-3.5 ${localUsesLeft > 0 ? "text-gold" : "text-white/20"}`} />
                <p className="text-[10px] font-heading font-bold uppercase tracking-wider text-white/50">
                  {roleData.ability}
                </p>
                <span
                  className={`ml-auto text-xs font-mono font-black ${
                    localUsesLeft > 0 ? "text-gold" : "text-white/20"
                  }`}
                >
                  {localUsesLeft}×
                </span>
              </div>

              {localUsesLeft === 0 ? (
                <p className="text-[10px] text-white/25 italic">Your power has been exhausted for this match.</p>
              ) : hasTextPower ? (
                <div className="flex gap-2">
                  <Input
                    value={clueText}
                    onChange={(e) => setClueText(e.target.value)}
                    placeholder={
                      roleData.role === "Sita"
                        ? "Share a true hint about your location..."
                        : "Plant a misleading trail..."
                    }
                    className="flex-1 h-8 text-xs bg-white/[0.04] border-white/10 placeholder:text-white/20"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") activatePower(clueText);
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={() => activatePower(clueText)}
                    disabled={isActing || !clueText.trim()}
                    className="h-8 px-4 text-xs font-heading font-bold shrink-0"
                    style={{
                      background: teamGlowBg,
                      border: `1px solid ${teamHex}40`,
                      color: teamHex,
                    }}
                  >
                    {roleData.role === "Sita" ? "🙏 Pray" : "🎭 Plant"}
                  </Button>
                </div>
              ) : hasTargetPower ? (
                <p className="text-[10px] text-blue-300/60 italic">
                  Click <span className="text-blue-300 font-semibold">Probe</span> on any warrior above to investigate them.
                </p>
              ) : (
                <Button
                  size="sm"
                  onClick={() => activatePower()}
                  disabled={isActing}
                  className="w-full h-8 text-xs font-heading font-bold"
                  style={{
                    background: teamGlowBg,
                    border: `1px solid ${teamHex}40`,
                    color: teamHex,
                  }}
                >
                  {roleData.role === "Rama" ? "👁️ Activate Divine Vision" : "🌑 Cast Shadow Mask"}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: Team Chat ── */}
        <aside
          className="w-[255px] shrink-0 flex flex-col rounded-xl border bg-black/45 backdrop-blur-xl overflow-hidden"
          style={{ borderColor: `${teamHex}18` }}
        >
          <div
            className="px-3 py-2.5 border-b bg-black/20 shrink-0 flex items-center gap-2"
            style={{ borderColor: `${teamHex}12` }}
          >
            <MessageSquare className="h-3.5 w-3.5" style={{ color: teamHex + "cc" }} />
            <span
              className="text-[10px] font-heading font-bold uppercase tracking-widest"
              style={{ color: teamHex + "cc" }}
            >
              Team {roleData.team}
            </span>
            <span className="ml-auto text-[9px] text-white/20 font-mono">{messages.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
            {messages.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <p className="text-[11px] text-white/20 italic text-center leading-relaxed">
                  Your team chat is empty.<br />Coordinate your strategy!
                </p>
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m, i) => {
                const isSelf = m.userId === user?.id;
                return (
                  <motion.div
                    key={`${i}-${m.timestamp}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                  >
                    <span className="text-[9px] text-white/25 mb-0.5 px-1">{m.username}</span>
                    <div
                      className="px-2.5 py-1.5 rounded-xl text-xs max-w-[92%] leading-relaxed"
                      style={
                        isSelf
                          ? { background: `${teamHex}22`, border: `1px solid ${teamHex}30`, color: "#e2e8f0" }
                          : { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(226,232,240,0.8)" }
                      }
                    >
                      {m.message}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={sendMessage}
            className="p-2 border-t bg-black/30 flex gap-1.5 shrink-0"
            style={{ borderColor: `${teamHex}10` }}
          >
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Message your team..."
              className="flex-1 h-8 text-xs bg-white/[0.04] border-white/[0.08] placeholder:text-white/20 focus-visible:ring-0 focus-visible:border-white/20"
            />
            <Button
              type="submit"
              size="icon"
              className="h-8 w-8 shrink-0 transition-all hover:scale-105"
              style={{
                background: `${teamHex}20`,
                border: `1px solid ${teamHex}35`,
                color: teamHex,
              }}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}
