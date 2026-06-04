import { useEffect, useState, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { Loader2, Send, Shield, Search, Eye, AlertTriangle } from "lucide-react";
import { useGetMatch, useGetClues, useGetMyRole, useGetRoomPlayers } from "@workspace/api-client-react";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Game() {
  const { matchId } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  const [chatMessage, setChatMessage] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: match, isLoading: isLoadingMatch } = useGetMatch(matchId!, { query: { enabled: !!matchId } });
  const { data: clues } = useGetClues(matchId!, { query: { enabled: !!matchId } });
  const { data: role } = useGetMyRole(matchId!, { query: { enabled: !!matchId } });
  const { data: players } = useGetRoomPlayers(match?.roomId || "", { query: { enabled: !!match?.roomId } });

  const [localTimeLeft, setLocalTimeLeft] = useState(match?.timeLeft || 0);

  useEffect(() => {
    if (match) {
      setLocalTimeLeft(match.timeLeft);
      if (match.status === "finished") {
        setLocation(`/result/${matchId}`);
      }
    }
  }, [match, matchId, setLocation]);

  useEffect(() => {
    if (!socket || !isConnected || !match || !user || !role) return;

    socket.on("teamMessage", (data) => {
      setMessages((prev) => [...prev, data]);
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    });

    socket.on("timerUpdate", (data) => {
      setLocalTimeLeft(data.timeLeft);
      if (data.timeLeft <= 0) {
        setLocation(`/result/${matchId}`);
      }
    });

    return () => {
      socket.off("teamMessage");
      socket.off("timerUpdate");
    };
  }, [socket, isConnected, match, user, role, matchId, setLocation]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || !socket || !match || !role) return;

    socket.emit("teamMessage", {
      roomCode: match.roomId,
      message: chatMessage.trim(),
      team: role.team,
    });
    setChatMessage("");
  };

  if (isLoadingMatch || !match || !role) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const isRama = role.team === "RAMA";
  const teamColor = isRama ? "text-rama" : "text-lanka";
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen w-full bg-background flex flex-col overflow-hidden p-2 gap-2">
      {/* Top Bar */}
      <header className="h-16 flex items-center justify-between px-4 bg-card/40 border border-white/10 rounded-lg">
        <div className="flex items-center gap-4">
          <div className={`px-4 py-1.5 rounded bg-black/50 border ${isRama ? 'border-rama/50' : 'border-lanka/50'}`}>
            <span className="text-xs uppercase tracking-widest text-muted-foreground mr-2">Role:</span>
            <span className={`font-heading font-bold ${teamColor}`}>{role.role}</span>
          </div>
        </div>
        <div className="text-center">
          <div className={`text-3xl font-mono font-black ${localTimeLeft < 120 ? 'text-destructive animate-pulse' : 'text-gold'}`}>
            {formatTime(localTimeLeft)}
          </div>
        </div>
        <div>
           <span className="text-xs uppercase tracking-widest text-muted-foreground mr-2">Guesses Left:</span>
           <span className="text-xl font-bold text-white">{match.guessesLeft}</span>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex gap-2 overflow-hidden">
        
        {/* Left: Players */}
        <Card className="w-64 bg-card/60 border-white/10 flex flex-col rounded-lg">
          <CardHeader className="py-3 px-4 border-b border-white/10 bg-black/20">
            <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground">Warriors</CardTitle>
          </CardHeader>
          <ScrollArea className="flex-1 p-2">
            <div className="space-y-2">
              {players?.map((p) => (
                <div key={p.userId} className="flex items-center gap-3 p-2 rounded hover:bg-white/5 border border-transparent hover:border-white/10 cursor-pointer">
                   <Avatar className="h-8 w-8">
                      <AvatarImage src={p.avatar || undefined} />
                      <AvatarFallback className="bg-primary/20 text-xs">{p.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-primary-foreground truncate">{p.username}</span>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>

        {/* Center: Clues & Chat */}
        <div className="flex-1 flex flex-col gap-2 min-w-0">
          <Card className="flex-[2] bg-card/40 border-white/10 flex flex-col rounded-lg overflow-hidden">
            <Tabs defaultValue="all" className="flex-1 flex flex-col h-full">
              <div className="flex items-center justify-between px-4 border-b border-white/10 bg-black/20">
                <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground py-3">Clue Board</CardTitle>
                <TabsList className="bg-transparent h-auto p-0">
                  <TabsTrigger value="all" className="text-xs data-[state=active]:bg-white/10 rounded-none border-b-2 border-transparent data-[state=active]:border-gold">All</TabsTrigger>
                  <TabsTrigger value="real" className="text-xs data-[state=active]:bg-white/10 rounded-none border-b-2 border-transparent data-[state=active]:border-rama">Real</TabsTrigger>
                  <TabsTrigger value="fake" className="text-xs data-[state=active]:bg-white/10 rounded-none border-b-2 border-transparent data-[state=active]:border-lanka">Fake</TabsTrigger>
                  <TabsTrigger value="system" className="text-xs data-[state=active]:bg-white/10 rounded-none border-b-2 border-transparent data-[state=active]:border-gold">System</TabsTrigger>
                </TabsList>
              </div>
              <div className="flex-1 overflow-auto p-4 relative">
                 <TabsContent value="all" className="m-0 h-full">
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                      {clues?.map(c => (
                        <div key={c.id} className={`p-4 rounded border bg-black/40 ${c.clueType === 'real' ? 'border-rama/30 text-rama' : c.clueType === 'fake' ? 'border-lanka/30 text-lanka' : c.clueType === 'system' ? 'border-gold/30 text-gold' : 'border-white/20 text-white'}`}>
                          <p className="text-sm">{c.clueText}</p>
                          {c.createdByUsername && <p className="text-xs opacity-50 mt-2">- {c.createdByUsername}</p>}
                        </div>
                      ))}
                    </div>
                 </TabsContent>
                 {/* Empty states for other tabs for brevity */}
                 <TabsContent value="real" className="m-0 h-full text-muted-foreground text-sm p-4">Real clues filtered.</TabsContent>
                 <TabsContent value="fake" className="m-0 h-full text-muted-foreground text-sm p-4">Fake clues filtered.</TabsContent>
                 <TabsContent value="system" className="m-0 h-full text-muted-foreground text-sm p-4">System events.</TabsContent>
              </div>
            </Tabs>
          </Card>

          <Card className="flex-1 bg-card/60 border-white/10 flex flex-col rounded-lg">
             <CardHeader className="py-2 px-4 border-b border-white/10 bg-black/20 flex flex-row items-center justify-between">
                <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   Team Chat <span className={`text-xs px-2 py-0.5 rounded ${isRama ? 'bg-rama/20 text-rama' : 'bg-lanka/20 text-lanka'}`}>Team {role.team}</span>
                </CardTitle>
             </CardHeader>
             <div className="flex-1 overflow-auto p-4 space-y-3" ref={scrollRef}>
                {messages.map((m, i) => (
                  <div key={i} className={`flex flex-col ${m.username === user.username ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-muted-foreground mb-1">{m.username}</span>
                    <div className={`px-3 py-2 rounded-lg max-w-[80%] text-sm ${m.username === user.username ? (isRama ? 'bg-rama/30 border border-rama/50' : 'bg-lanka/30 border border-lanka/50') : 'bg-white/10 border border-white/20'}`}>
                      {m.message}
                    </div>
                  </div>
                ))}
             </div>
             <form onSubmit={sendMessage} className="p-3 border-t border-white/10 bg-black/40 flex gap-2">
                <Input 
                  value={chatMessage} 
                  onChange={e => setChatMessage(e.target.value)} 
                  placeholder="Strategize with your team..." 
                  className="bg-black/50 border-white/20 text-sm h-9"
                />
                <Button type="submit" size="icon" className="h-9 w-9 bg-primary/20 hover:bg-primary/40 text-primary">
                  <Send className="h-4 w-4" />
                </Button>
             </form>
          </Card>
        </div>

        {/* Right: Actions */}
        <Card className="w-64 bg-card/60 border-white/10 flex flex-col rounded-lg">
          <CardHeader className="py-3 px-4 border-b border-white/10 bg-black/20">
            <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground">Power Actions</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="p-4 rounded-lg bg-white/5 border border-white/10 text-center">
              <p className="text-xs uppercase text-muted-foreground mb-1">Uses Left</p>
              <p className="text-3xl font-black font-heading text-gold">{role.usesLeft}</p>
            </div>
            
            <Button disabled={role.usesLeft === 0} className="w-full h-12 justify-start gap-3 bg-white/10 hover:bg-white/20 text-white border border-white/20">
              <Search className="h-4 w-4 text-gold" />
              Use Ability
            </Button>
            
            {role.role !== "Sita" && (
              <Button variant="outline" className="w-full h-12 justify-start gap-3 border-white/20 text-white hover:bg-white/10 hover:text-white mt-auto">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                Guess Sita
              </Button>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
