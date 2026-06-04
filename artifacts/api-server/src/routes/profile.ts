import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { findOne, findAll, insert, update, readStore } from "../lib/store.js";
import { authenticate, type AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

interface StoredUser {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  googleId: string | null;
}

interface StoredProfile {
  id: string;
  userId: string;
  matchesPlayed: number;
  matchesWon: number;
  favoriteRole: string | null;
}

router.get("/", authenticate, (req: AuthRequest, res) => {
  const user = findOne<StoredUser>("users", (u) => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const profile = findOne<StoredProfile>("profiles", (p) => p.userId === req.userId);
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    matchesPlayed: profile?.matchesPlayed || 0,
    matchesWon: profile?.matchesWon || 0,
    favoriteRole: profile?.favoriteRole || null,
  });
});

router.patch("/", authenticate, (req: AuthRequest, res) => {
  const { username, avatar } = req.body as { username?: string; avatar?: string | null };
  const user = findOne<StoredUser>("users", (u) => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const updated = update<StoredUser>("users", (u) => u.id === req.userId, (u) => ({
    ...u,
    username: username || u.username,
    avatar: avatar !== undefined ? avatar : u.avatar,
  }));
  const profile = findOne<StoredProfile>("profiles", (p) => p.userId === req.userId);
  res.json({
    id: updated!.id,
    username: updated!.username,
    email: updated!.email,
    avatar: updated!.avatar,
    matchesPlayed: profile?.matchesPlayed || 0,
    matchesWon: profile?.matchesWon || 0,
    favoriteRole: profile?.favoriteRole || null,
  });
});

router.get("/leaderboard", (req, res) => {
  const profiles = findAll<StoredProfile>("profiles", () => true)
    .sort((a, b) => b.matchesWon - a.matchesWon)
    .slice(0, 10);
  const users = readStore<StoredUser>("users");
  const result = profiles.map((p) => {
    const user = users.find((u) => u.id === p.userId);
    return {
      userId: p.userId,
      username: user?.username || "Unknown",
      matchesWon: p.matchesWon,
      matchesPlayed: p.matchesPlayed,
      avatar: user?.avatar || null,
    };
  });
  res.json(result);
});

export default router;
