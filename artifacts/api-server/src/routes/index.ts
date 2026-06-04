import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import roomsRouter from "./rooms.js";
import gameRouter from "./game.js";
import profileRouter from "./profile.js";
import friendsRouter from "./friends.js";
import { findAll, readStore } from "../lib/store.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/rooms", roomsRouter);
router.use("/matches", gameRouter);
router.use("/profile", profileRouter);
router.use("/friends", friendsRouter);

router.get("/leaderboard", (req, res) => {
  interface StoredProfile { id: string; userId: string; matchesPlayed: number; matchesWon: number; favoriteRole: string | null; }
  interface StoredUser { id: string; username: string; avatar: string | null; }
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
