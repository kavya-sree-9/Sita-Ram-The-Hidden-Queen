import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { SocketProvider } from "@/hooks/use-socket";
import { ProtectedRoute } from "@/components/protected-route";
import NotFound from "@/pages/not-found";

import Splash from "@/pages/splash";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Home from "@/pages/home";
import CreateRoom from "@/pages/create-room";
import JoinRoom from "@/pages/join-room";
import Profile from "@/pages/profile";
import Leaderboard from "@/pages/leaderboard";
import Settings from "@/pages/settings";
import Lobby from "@/pages/lobby";
import RoleReveal from "@/pages/role-reveal";
import Game from "@/pages/game";
import Result from "@/pages/result";
import Friends from "@/pages/friends";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Splash} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      <Route path="/home">
        <ProtectedRoute component={Home} />
      </Route>
      <Route path="/create-room">
        <ProtectedRoute component={CreateRoom} />
      </Route>
      <Route path="/join-room">
        <ProtectedRoute component={JoinRoom} />
      </Route>
      <Route path="/lobby/:code">
        <ProtectedRoute component={Lobby} />
      </Route>
      <Route path="/role/:matchId">
        <ProtectedRoute component={RoleReveal} />
      </Route>
      <Route path="/game/:matchId">
        <ProtectedRoute component={Game} />
      </Route>
      <Route path="/result/:matchId">
        <ProtectedRoute component={Result} />
      </Route>
      <Route path="/profile">
        <ProtectedRoute component={Profile} />
      </Route>
      <Route path="/leaderboard">
        <ProtectedRoute component={Leaderboard} />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>
      <Route path="/friends">
        <ProtectedRoute component={Friends} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
