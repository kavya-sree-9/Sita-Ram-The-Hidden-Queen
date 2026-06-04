import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { findOne, findAll, insert, update, readStore } from "../lib/store.js";
import { authenticate, type AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

interface StoredRoom {
  id: string;
  roomCode: string;
  roomName: string;
  maxPlayers: number;
  passwordHash: string | null;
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
  email: string;
  avatar: string | null;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function uniqueRoomCode(): string {
  let code = generateRoomCode();
  let attempts = 0;
  while (findOne<StoredRoom>("rooms", (r) => r.roomCode === code && r.status !== "finished") && attempts < 20) {
    code = generateRoomCode();
    attempts++;
  }
  return code;
}

router.post("/", authenticate, (req: AuthRequest, res) => {
  try {
    const { roomName, maxPlayers, password } = req.body as { roomName: string; maxPlayers: number; password?: string };
    if (!roomName || !maxPlayers) {
      res.status(400).json({ error: "Room name and max players are required" });
      return;
    }
    if (![6, 10, 20, 40, 50].includes(maxPlayers)) {
      res.status(400).json({ error: "Max players must be 6, 10, 20, 40, or 50" });
      return;
    }
    const roomCode = uniqueRoomCode();
    const room: StoredRoom = {
      id: uuidv4(),
      roomCode,
      roomName,
      maxPlayers,
      passwordHash: password || null,
      status: "waiting",
      hostId: req.userId!,
      matchId: null,
      createdAt: new Date().toISOString(),
    };
    insert("rooms", room);
    const roomPlayer: StoredRoomPlayer = {
      id: uuidv4(),
      roomId: room.id,
      userId: req.userId!,
      joinedAt: new Date().toISOString(),
    };
    insert("room_players", roomPlayer);
    const currentPlayers = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id).length;
    res.status(201).json({
      id: room.id,
      roomCode: room.roomCode,
      roomName: room.roomName,
      maxPlayers: room.maxPlayers,
      currentPlayers,
      status: room.status,
      hasPassword: !!room.passwordHash,
      matchId: room.matchId,
    });
  } catch (err) {
    req.log.error({ err }, "createRoom error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:code", (req, res) => {
  const room = findOne<StoredRoom>("rooms", (r) => r.roomCode === req.params["code"]);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  const currentPlayers = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id).length;
  res.json({
    id: room.id,
    roomCode: room.roomCode,
    roomName: room.roomName,
    maxPlayers: room.maxPlayers,
    currentPlayers,
    status: room.status,
    hasPassword: !!room.passwordHash,
    matchId: room.matchId,
  });
});

router.post("/:code/join", authenticate, (req: AuthRequest, res) => {
  try {
    const room = findOne<StoredRoom>("rooms", (r) => r.roomCode === req.params["code"]);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    if (room.status !== "waiting") {
      res.status(400).json({ error: "Game already started" });
      return;
    }
    const players = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id);
    if (players.length >= room.maxPlayers) {
      res.status(400).json({ error: "Room is full" });
      return;
    }
    const alreadyJoined = players.find((p) => p.userId === req.userId);
    if (alreadyJoined) {
      res.json({
        id: room.id,
        roomCode: room.roomCode,
        roomName: room.roomName,
        maxPlayers: room.maxPlayers,
        currentPlayers: players.length,
        status: room.status,
        hasPassword: !!room.passwordHash,
        matchId: room.matchId,
      });
      return;
    }
    const roomPlayer: StoredRoomPlayer = {
      id: uuidv4(),
      roomId: room.id,
      userId: req.userId!,
      joinedAt: new Date().toISOString(),
    };
    insert("room_players", roomPlayer);
    const currentPlayers = players.length + 1;
    res.json({
      id: room.id,
      roomCode: room.roomCode,
      roomName: room.roomName,
      maxPlayers: room.maxPlayers,
      currentPlayers,
      status: room.status,
      hasPassword: !!room.passwordHash,
      matchId: room.matchId,
    });
  } catch (err) {
    req.log.error({ err }, "joinRoom error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:code/players", (req, res) => {
  const room = findOne<StoredRoom>("rooms", (r) => r.roomCode === req.params["code"]);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  const players = findAll<StoredRoomPlayer>("room_players", (rp) => rp.roomId === room.id);
  const users = readStore<StoredUser>("users");
  const result = players.map((rp) => {
    const user = users.find((u) => u.id === rp.userId);
    return {
      userId: rp.userId,
      username: user?.username || "Unknown",
      avatar: user?.avatar || null,
      ready: true,
    };
  });
  res.json(result);
});

export default router;
