import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDefaultUses, getRoleAbility } from "../lib/roles.js";
import { findAll, findOne, insert, readStore, update } from "../lib/store.js";
import { authenticate, type AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

// Helper function to safely get string params
function getStringParam(param: string | string[] | undefined, paramName: string): string {
  if (!param) {
    throw new Error(`${paramName} is required`);
  }
  if (Array.isArray(param)) {
    throw new Error(`${paramName} must be a single value, got array`);
  }
  return param;
}

interface StoredMatch {
  id: string;
  roomId: string;
  status: "active" | "finished";
  startedAt: string;
  finishedAt: string | null;
  winner: string | null;
  guessesLeft: number;
  timeLimit: number;
  divineArrowFired: boolean;
}

interface StoredPlayerRole {
  id: string;
  matchId: string;
  userId: string;
  role: string;
  team: string;
  playerNumber: number;
  usesLeft: number;
}

interface StoredRoom {
  id: string;
  roomCode: string;
  roomName: string;
}

interface StoredClue {
  id: string;
  matchId: string;
  clueText: string;
  clueType: "real" | "fake" | "divine" | "system";
  createdBy: string | null;
  createdAt: string;
}

interface StoredInvestigation {
  id: string;
  matchId: string;
  investigatorId: string;
  targetId: string;
  result: string;
  createdAt: string;
}

interface StoredGuess {
  id: string;
  matchId: string;
  guessedBy: string;
  targetId: string;
  correct: boolean;
  createdAt: string;
}

interface StoredUser {
  id: string;
  username: string;
  avatar: string | null;
}

interface StoredProfile {
  id: string;
  userId: string;
  matchesPlayed: number;
  matchesWon: number;
  favoriteRole: string | null;
}

router.get("/:matchId", authenticate, (req: AuthRequest, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const room = findOne<StoredRoom>("rooms", (r) => r.id === match.roomId);
  const startTime = new Date(match.startedAt).getTime();
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const timeLeft = Math.max(0, match.timeLimit - elapsed);
  res.json({
    id: match.id,
    roomId: match.roomId,
    roomCode: room?.roomCode || null,
    status: match.status,
    timeLeft,
    winner: match.winner,
    guessesLeft: match.guessesLeft,
  });
});

router.get("/:matchId/players", authenticate, (req: AuthRequest, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const playerRoles = findAll<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId);
  const users = readStore<StoredUser>("users");
  const result = playerRoles
    .map((pr) => {
      const user = users.find((u) => u.id === pr.userId);
      return {
        userId: pr.userId,
        username: user?.username || "Unknown",
        avatar: (user as any)?.avatar || null,
        playerNumber: pr.playerNumber,
      };
    })
    .sort((a, b) => a.playerNumber - b.playerNumber);
  res.json(result);
});

router.get("/:matchId/clues", authenticate, (req: AuthRequest, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const clues = findAll<StoredClue>("clues", (c) => c.matchId === matchId);
  const users = readStore<StoredUser>("users");
  const result = clues.map((c) => {
    const creator = c.createdBy ? users.find((u) => u.id === c.createdBy) : null;
    return {
      id: c.id,
      matchId: c.matchId,
      clueText: c.clueText,
      clueType: c.clueType,
      createdBy: c.createdBy,
      createdByUsername: creator?.username || null,
      createdAt: c.createdAt,
    };
  });
  res.json(result);
});

router.post("/:matchId/clues/add", authenticate, (req: AuthRequest, res) => {
  const { clueText, clueType } = req.body as { clueText: string; clueType: string };
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match || match.status !== "active") {
    res.status(400).json({ error: "Match not active" });
    return;
  }
  const playerRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === req.userId);
  if (!playerRole) {
    res.status(403).json({ error: "Not in this match" });
    return;
  }
  if (playerRole.usesLeft <= 0) {
    res.status(400).json({ error: "No uses left" });
    return;
  }
  update<StoredPlayerRole>("player_roles", (pr) => pr.id === playerRole.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
  const clue: StoredClue = {
    id: uuidv4(),
    matchId,
    clueText,
    clueType: clueType as StoredClue["clueType"],
    createdBy: req.userId!,
    createdAt: new Date().toISOString(),
  };
  insert("clues", clue);
  const users = readStore<StoredUser>("users");
  const creator = users.find((u) => u.id === req.userId);
  res.status(201).json({ ...clue, createdByUsername: creator?.username || null });
});

router.post("/:matchId/investigate", authenticate, (req: AuthRequest, res) => {
  const { targetUserId } = req.body as { targetUserId: string };
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match || match.status !== "active") {
    res.status(400).json({ error: "Match not active" });
    return;
  }
  const investigator = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === req.userId);
  if (!investigator || investigator.role !== "Hanuman") {
    res.status(403).json({ error: "Only Hanuman can investigate" });
    return;
  }
  if (investigator.usesLeft <= 0) {
    res.status(400).json({ error: "No investigation uses left" });
    return;
  }
  const target = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === targetUserId);
  if (!target) {
    res.status(404).json({ error: "Target player not found in match" });
    return;
  }
  const users = readStore<StoredUser>("users");
  const targetUser = users.find((u) => u.id === targetUserId);
  const demonGuard = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.role === "DemonGuard" && pr.usesLeft > 0);
  if (demonGuard && Math.random() < 0.4) {
    update<StoredPlayerRole>("player_roles", (pr) => pr.id === demonGuard.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
    update<StoredPlayerRole>("player_roles", (pr) => pr.id === investigator.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
    insert<StoredInvestigation>("investigations", { id: uuidv4(), matchId, investigatorId: req.userId!, targetId: targetUserId, result: "blocked", createdAt: new Date().toISOString() });
    res.json({ result: "blocked", targetUsername: targetUser?.username || "Unknown" });
    return;
  }
  const indrajit = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.role === "Indrajit" && pr.usesLeft > 0);
  if (indrajit && Math.random() < 0.3) {
    update<StoredPlayerRole>("player_roles", (pr) => pr.id === indrajit.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
    update<StoredPlayerRole>("player_roles", (pr) => pr.id === investigator.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
    insert<StoredInvestigation>("investigations", { id: uuidv4(), matchId, investigatorId: req.userId!, targetId: targetUserId, result: "altered", createdAt: new Date().toISOString() });
    res.json({ result: "altered", targetUsername: targetUser?.username || "Unknown" });
    return;
  }
  const isSuspicious = target.team === "LANKA";
  update<StoredPlayerRole>("player_roles", (pr) => pr.id === investigator.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
  const result = isSuspicious ? "suspicious" : "not_suspicious";
  insert<StoredInvestigation>("investigations", { id: uuidv4(), matchId, investigatorId: req.userId!, targetId: targetUserId, result, createdAt: new Date().toISOString() });
  res.json({ result, targetUsername: targetUser?.username || "Unknown" });
});

router.post("/:matchId/guess", authenticate, (req: AuthRequest, res) => {
  const { targetUserId } = req.body as { targetUserId: string };
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match || match.status !== "active") {
    res.status(400).json({ error: "Match not active" });
    return;
  }
  const guesser = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === req.userId);
  if (!guesser || guesser.team !== "RAMA") {
    res.status(403).json({ error: "Only Team Rama can guess" });
    return;
  }
  if (match.guessesLeft <= 0) {
    res.status(400).json({ error: "No guesses left" });
    return;
  }
  const target = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === targetUserId);
  if (!target) {
    res.status(404).json({ error: "Target not found" });
    return;
  }
  const isShapeShifter = target.role === "ShapeShifter";
  const isSita = target.role === "Sita";
  const guessesLeft = match.guessesLeft - 1;
  update<StoredMatch>("matches", (m) => m.id === matchId, (m) => ({ ...m, guessesLeft }));
  insert<StoredGuess>("guesses", { id: uuidv4(), matchId, guessedBy: req.userId!, targetId: targetUserId, correct: isSita, createdAt: new Date().toISOString() });
  if (isShapeShifter) {
    res.json({ correct: false, message: "Decoy Found! A shape-shifter was exposed.", guessesLeft, matchWinner: null });
    return;
  }
  if (isSita) {
    update<StoredMatch>("matches", (m) => m.id === matchId, (m) => ({ ...m, status: "finished", winner: "RAMA", finishedAt: new Date().toISOString() }));
    updateProfileStats(matchId, "RAMA");
    res.json({ correct: true, message: "Sita Found! Team Rama wins!", guessesLeft: 0, matchWinner: "RAMA" });
    return;
  }
  if (guessesLeft === 0) {
    update<StoredMatch>("matches", (m) => m.id === matchId, (m) => ({ ...m, status: "finished", winner: "LANKA", finishedAt: new Date().toISOString() }));
    updateProfileStats(matchId, "LANKA");
    res.json({ correct: false, message: "All guesses exhausted. Team Lanka wins!", guessesLeft: 0, matchWinner: "LANKA" });
    return;
  }
  res.json({ correct: false, message: "Wrong guess. Keep searching.", guessesLeft, matchWinner: null });
});

router.get("/:matchId/role", authenticate, (req: AuthRequest, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const playerRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId && pr.userId === req.userId);
  if (!playerRole) {
    res.status(404).json({ error: "Role not found" });
    return;
  }
  res.json({
    role: playerRole.role,
    team: playerRole.team,
    usesLeft: playerRole.usesLeft,
    ability: getRoleAbility(playerRole.role as Parameters<typeof getRoleAbility>[0]),
    playerNumber: playerRole.playerNumber,
  });
});

router.get("/:matchId/stats", authenticate, (req: AuthRequest, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match) { res.status(404).json({ error: "Match not found" }); return; }
  const roles = findAll<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId);
  const users = readStore<StoredUser>("users");
  const clues = findAll<StoredClue>("clues", (c) => c.matchId === matchId && c.createdBy !== null);
  const investigations = findAll<StoredInvestigation>("investigations", (i) => i.matchId === matchId);
  const guesses = findAll<StoredGuess>("guesses", (g) => g.matchId === matchId);
  const players = roles.map((pr) => {
    const user = users.find((u) => u.id === pr.userId);
    const defaultUses = getDefaultUses(pr.role as Parameters<typeof getDefaultUses>[0]);
    return {
      userId: pr.userId,
      username: user?.username || "Unknown",
      avatar: (user as any)?.avatar || null,
      role: pr.role,
      team: pr.team,
      cluesPosted: clues.filter((c) => c.createdBy === pr.userId).length,
      powersUsed: Math.max(0, defaultUses - pr.usesLeft),
      investigationsDone: investigations.filter((i) => i.investigatorId === pr.userId).length,
      guessesMade: guesses.filter((g) => g.guessedBy === pr.userId).length,
      won: match.winner !== null && pr.team === match.winner,
    };
  });
  res.json({ matchId: match.id, winner: match.winner, players });
});

router.get("/:matchId/result", (req, res) => {
  const matchId = getStringParam(req.params.matchId, 'matchId');
  const match = findOne<StoredMatch>("matches", (m) => m.id === matchId);
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const roles = findAll<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId);
  const users = readStore<StoredUser>("users");
  const roleReveal = roles.map((pr) => {
    const user = users.find((u) => u.id === pr.userId);
    return {
      userId: pr.userId,
      username: user?.username || "Unknown",
      role: pr.role,
      team: pr.team,
    };
  });
  res.json({
    matchId: match.id,
    winner: match.winner || "LANKA",
    roles: roleReveal,
  });
});

function updateProfileStats(matchId: string, winner: string): void {
  const roles = findAll<StoredPlayerRole>("player_roles", (pr) => pr.matchId === matchId);
  roles.forEach((pr) => {
    const profile = findOne<StoredProfile>("profiles", (p) => p.userId === pr.userId);
    if (profile) {
      update<StoredProfile>("profiles", (p) => p.userId === pr.userId, (p) => ({
        ...p,
        matchesPlayed: p.matchesPlayed + 1,
        matchesWon: pr.team === winner ? p.matchesWon + 1 : p.matchesWon,
      }));
    } else {
      insert<StoredProfile>("profiles", {
        id: uuidv4(),
        userId: pr.userId,
        matchesPlayed: 1,
        matchesWon: pr.team === winner ? 1 : 0,
        favoriteRole: pr.role,
      });
    }
  });
}

export default router;