import type { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";
import { v4 as uuidv4 } from "uuid";
import { findOne, findAll, insert, update, remove, readStore } from "../lib/store.js";
import { verifyToken } from "../lib/auth.js";
import { getRolesForSize, shuffleArray, getTeam, getDefaultUses } from "../lib/roles.js";
import { logger } from "../lib/logger.js";

interface StoredRoom {
  id: string;
  roomCode: string;
  roomName: string;
  maxPlayers: number;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  matchId: string | null;
  createdAt: string;
}

interface StoredRoomPlayer {
  id: string;
  roomId: string;
  userId: string;
  joinedAt: string;
}

interface StoredUser {
  id: string;
  username: string;
  avatar: string | null;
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

interface StoredClue {
  id: string;
  matchId: string;
  clueText: string;
  clueType: "real" | "fake" | "divine" | "system";
  createdBy: string | null;
  createdAt: string;
}

interface StoredClueReaction {
  id: string;
  clueId: string;
  matchId: string;
  userId: string;
  team: string;
  reaction: "suspicious" | "trustworthy";
}

const matchTimers = new Map<string, NodeJS.Timeout>();
const MATCH_DURATION = 10 * 60;

export function setupSockets(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    path: "/api/socket.io",
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Socket connected");

    socket.on("joinRoom", async (data: { roomCode: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) {
          socket.emit("error", { message: "Unauthorized" });
          return;
        }
        const userId = payload.userId;
        (socket as { userId?: string }).userId = userId;
        (socket as { roomCode?: string }).roomCode = data.roomCode;

        const room = findOne<StoredRoom>("rooms", (r) => r.roomCode === data.roomCode);
        if (!room) {
          socket.emit("error", { message: "Room not found" });
          return;
        }

        socket.join(`room:${data.roomCode}`);

        const players = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id);
        const users = readStore<StoredUser>("users");
        const playerList = players.map((rp) => {
          const user = users.find((u) => u.id === rp.userId);
          return { userId: rp.userId, username: user?.username || "Unknown", avatar: user?.avatar || null, ready: true };
        });

        io.to(`room:${data.roomCode}`).emit("playerJoined", {
          players: playerList,
          currentPlayers: players.length,
        });

        if (players.length >= room.maxPlayers && room.status === "waiting") {
          await startMatch(io, room, players, users);
        }
      } catch (err) {
        logger.error({ err }, "joinRoom socket error");
      }
    });

    socket.on("teamMessage", (data: { roomCode: string; message: string; team: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const users = readStore<StoredUser>("users");
        const user = users.find((u) => u.id === payload.userId);
        const msg = {
          username: user?.username || "Unknown",
          message: data.message,
          team: data.team,
          timestamp: new Date().toISOString(),
          userId: payload.userId,
        };
        if (data.team === "RAMA") {
          io.to(`team:RAMA:${data.roomCode}`).emit("teamMessage", msg);
        } else if (data.team === "LANKA") {
          io.to(`team:LANKA:${data.roomCode}`).emit("teamMessage", msg);
        }
      } catch (err) {
        logger.error({ err }, "teamMessage socket error");
      }
    });

    socket.on("joinTeamChat", (data: { roomCode: string; matchId: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const playerRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === data.matchId && pr.userId === payload.userId);
        if (!playerRole) return;
        socket.join(`team:${playerRole.team}:${data.roomCode}`);
      } catch (err) {
        logger.error({ err }, "joinTeamChat socket error");
      }
    });

    socket.on("usePower", async (data: { matchId: string; power: string; targetId?: string; clueText?: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const match = findOne<StoredMatch>("matches", (m) => m.id === data.matchId);
        if (!match || match.status !== "active") return;
        const playerRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === data.matchId && pr.userId === payload.userId);
        if (!playerRole || playerRole.usesLeft <= 0) return;

        if (playerRole.role === "Sita" && data.power === "prayer" && data.clueText) {
          update<StoredPlayerRole>("player_roles", (pr) => pr.id === playerRole.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
          const clue: StoredClue = { id: uuidv4(), matchId: data.matchId, clueText: data.clueText, clueType: "real", createdBy: payload.userId, createdAt: new Date().toISOString() };
          insert("clues", clue);
          const room = findOne<StoredRoom>("rooms", (r) => r.id === match.roomId);
          if (room) {
            const users = readStore<StoredUser>("users");
            const creator = users.find((u) => u.id === payload.userId);
            io.to(`room:${room.roomCode}`).emit("newClue", { ...clue, createdByUsername: creator?.username });
          }
        }
        if (playerRole.role === "Maricha" && data.power === "fakeClue" && data.clueText) {
          update<StoredPlayerRole>("player_roles", (pr) => pr.id === playerRole.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
          const clue: StoredClue = { id: uuidv4(), matchId: data.matchId, clueText: data.clueText, clueType: "fake", createdBy: payload.userId, createdAt: new Date().toISOString() };
          insert("clues", clue);
          const room = findOne<StoredRoom>("rooms", (r) => r.id === match.roomId);
          if (room) {
            const users = readStore<StoredUser>("users");
            const creator = users.find((u) => u.id === payload.userId);
            io.to(`room:${room.roomCode}`).emit("newClue", { ...clue, createdByUsername: creator?.username });
          }
        }
        if (playerRole.role === "Ravana" && data.power === "shadowMask") {
          const clues = findAll<StoredClue>("clues", (c) => c.matchId === data.matchId && c.clueType === "real");
          if (clues.length > 0) {
            const targetClue = clues[Math.floor(Math.random() * clues.length)]!;
            update<StoredClue>("clues", (c) => c.id === targetClue.id, (c) => ({ ...c, clueType: "system" }));
            update<StoredPlayerRole>("player_roles", (pr) => pr.id === playerRole.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
          }
        }
        if (playerRole.role === "Rama" && data.power === "divineVision") {
          const sitaRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === data.matchId && pr.role === "Sita");
          if (sitaRole) {
            update<StoredPlayerRole>("player_roles", (pr) => pr.id === playerRole.id, (pr) => ({ ...pr, usesLeft: pr.usesLeft - 1 }));
            const clue: StoredClue = { id: uuidv4(), matchId: data.matchId, clueText: `Sita's player number is ${sitaRole.playerNumber > 10 ? "above 10" : "10 or below"}.`, clueType: "divine", createdBy: null, createdAt: new Date().toISOString() };
            insert("clues", clue);
            const room = findOne<StoredRoom>("rooms", (r) => r.id === match.roomId);
            if (room) io.to(`room:${room.roomCode}`).emit("newClue", { ...clue, createdByUsername: "Divine Vision" });
          }
        }
      } catch (err) {
        logger.error({ err }, "usePower socket error");
      }
    });

    socket.on("reactToClue", (data: { matchId: string; clueId: string; reaction: "suspicious" | "trustworthy"; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const match = findOne<StoredMatch>("matches", (m) => m.id === data.matchId);
        if (!match || match.status !== "active") return;
        const playerRole = findOne<StoredPlayerRole>("player_roles", (pr) => pr.matchId === data.matchId && pr.userId === payload.userId);
        if (!playerRole) return;

        const existing = findOne<StoredClueReaction>("clue_reactions", (r) => r.clueId === data.clueId && r.userId === payload.userId);
        if (existing) {
          if (existing.reaction === data.reaction) {
            remove<StoredClueReaction>("clue_reactions", (r) => r.id === existing.id);
          } else {
            update<StoredClueReaction>("clue_reactions", (r) => r.id === existing.id, (r) => ({ ...r, reaction: data.reaction }));
          }
        } else {
          insert<StoredClueReaction>("clue_reactions", { id: uuidv4(), clueId: data.clueId, matchId: data.matchId, userId: payload.userId, team: playerRole.team, reaction: data.reaction });
        }

        const teamReactions = findAll<StoredClueReaction>("clue_reactions", (r) => r.clueId === data.clueId && r.team === playerRole.team);
        const suspicious = teamReactions.filter((r) => r.reaction === "suspicious").length;
        const trustworthy = teamReactions.filter((r) => r.reaction === "trustworthy").length;
        const room = findOne<StoredRoom>("rooms", (r) => r.id === match.roomId);
        if (room) {
          io.to(`team:${playerRole.team}:${room.roomCode}`).emit("clueReaction", { clueId: data.clueId, suspicious, trustworthy });
        }
      } catch (err) {
        logger.error({ err }, "reactToClue socket error");
      }
    });

    socket.on("forceStart", async (data: { roomCode: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const room = findOne<StoredRoom>("rooms", (r) => r.roomCode === data.roomCode);
        if (!room || room.hostId !== payload.userId || room.status !== "waiting") return;
        const players = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id);
        const users = readStore<StoredUser>("users");
        if (players.length >= 1) {
          await startMatch(io, room, players, users);
        }
      } catch (err) {
        logger.error({ err }, "forceStart socket error");
      }
    });

    socket.on("joinUserRoom", (data: { token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        socket.join(`user:${payload.userId}`);
        logger.info({ userId: payload.userId }, "User joined personal room");
      } catch (err) {
        logger.error({ err }, "joinUserRoom socket error");
      }
    });

    socket.on("friendInvite", (data: { toUserId: string; roomCode: string; token: string }) => {
      try {
        const payload = verifyToken(data.token);
        if (!payload) return;
        const users = readStore<StoredUser>("users");
        const from = users.find((u) => u.id === payload.userId);
        io.to(`user:${data.toUserId}`).emit("friendInvite", {
          fromUserId: payload.userId,
          fromUsername: from?.username || "Unknown",
          roomCode: data.roomCode,
        });
      } catch (err) {
        logger.error({ err }, "friendInvite socket error");
      }
    });

    socket.on("disconnect", () => {
      logger.info({ socketId: socket.id }, "Socket disconnected");
    });
  });

  return io;
}

async function startMatch(io: SocketServer, room: StoredRoom, players: StoredRoomPlayer[], users: StoredUser[]): Promise<void> {
  update<StoredRoom>("rooms", (r) => r.id === room.id, (r) => ({ ...r, status: "playing" }));

  const matchId = uuidv4();
  const match: StoredMatch = {
    id: matchId,
    roomId: room.id,
    status: "active",
    startedAt: new Date().toISOString(),
    finishedAt: null,
    winner: null,
    guessesLeft: 3,
    timeLimit: MATCH_DURATION,
    divineArrowFired: false,
  };
  insert("matches", match);
  update<StoredRoom>("rooms", (r) => r.id === room.id, (r) => ({ ...r, matchId }));

  const roles = getRolesForSize(players.length);
  const shuffledPlayers = shuffleArray(players.map((p) => p.userId));
  const shuffledRoles = shuffleArray(roles.slice(0, shuffledPlayers.length));

  shuffledPlayers.forEach((userId, index) => {
    const role = shuffledRoles[index] ?? "Scout";
    const team = getTeam(role);
    const playerRole: StoredPlayerRole = {
      id: uuidv4(),
      matchId,
      userId,
      role,
      team,
      playerNumber: index + 1,
      usesLeft: getDefaultUses(role),
    };
    insert("player_roles", playerRole);
    const user = users.find((u) => u.id === userId);
    const socketInRoom = [...io.sockets.sockets.values()].find((s) => (s as { userId?: string }).userId === userId);
    if (socketInRoom) {
      socketInRoom.emit("roleAssigned", {
        matchId,
        role,
        team,
        ability: "",
        playerNumber: index + 1,
        usesLeft: getDefaultUses(role),
      });
    }
    logger.info({ userId, username: user?.username, role, team, playerNumber: index + 1 }, "Role assigned");
  });

  io.to(`room:${room.roomCode}`).emit("matchStart", { matchId });

  const divineArrowAt = Math.floor(MATCH_DURATION * 0.6);
  const timer = setInterval(() => {
    const currentMatch = findOne<StoredMatch>("matches", (m) => m.id === matchId);
    if (!currentMatch || currentMatch.status !== "active") {
      clearInterval(timer);
      matchTimers.delete(matchId);
      if (currentMatch?.status === "finished" && currentMatch.winner) {
        io.to(`room:${room.roomCode}`).emit("matchEnd", { winner: currentMatch.winner, reason: "game_over" });
      }
      return;
    }
    const elapsed = Math.floor((Date.now() - new Date(currentMatch.startedAt).getTime()) / 1000);
    const timeLeft = Math.max(0, MATCH_DURATION - elapsed);
    io.to(`room:${room.roomCode}`).emit("timerUpdate", { timeLeft });
    if (!currentMatch.divineArrowFired && elapsed >= divineArrowAt) {
      update<StoredMatch>("matches", (m) => m.id === matchId, (m) => ({ ...m, divineArrowFired: true }));
      const fakesClues = findAll<StoredClue>("clues", (c) => c.matchId === matchId && c.clueType === "fake");
      if (fakesClues.length > 0) {
        const toDestroy = fakesClues[Math.floor(Math.random() * fakesClues.length)]!;
        update<StoredClue>("clues", (c) => c.id === toDestroy.id, (c) => ({ ...c, clueType: "system" }));
        const systemClue: StoredClue = { id: uuidv4(), matchId, clueText: "Divine Arrow Activated! One fake clue has been destroyed.", clueType: "system", createdBy: null, createdAt: new Date().toISOString() };
        insert("clues", systemClue);
        io.to(`room:${room.roomCode}`).emit("newClue", { ...systemClue, createdByUsername: "System" });
      }
    }
    if (timeLeft === 0) {
      clearInterval(timer);
      matchTimers.delete(matchId);
      update<StoredMatch>("matches", (m) => m.id === matchId, (m) => ({ ...m, status: "finished", winner: "LANKA", finishedAt: new Date().toISOString() }));
      io.to(`room:${room.roomCode}`).emit("matchEnd", { winner: "LANKA", reason: "Time expired" });
    }
  }, 1000);
  matchTimers.set(matchId, timer);
}
