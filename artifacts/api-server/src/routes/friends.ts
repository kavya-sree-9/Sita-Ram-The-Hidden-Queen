import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { findAll, findOne, insert, update, readStore } from "../lib/store.js";
import { authenticate, type AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

interface StoredUser {
  id: string;
  username: string;
  avatar: string | null;
}

router.get("/", authenticate, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const requests = findAll<FriendRequest>("friend_requests", (r) =>
    (r.fromUserId === userId || r.toUserId === userId) && r.status !== "rejected"
  );
  const users = readStore<StoredUser>("users");

  const friends = requests
    .filter((r) => r.status === "accepted")
    .map((r) => {
      const friendId = r.fromUserId === userId ? r.toUserId : r.fromUserId;
      const friend = users.find((u) => u.id === friendId);
      return { requestId: r.id, userId: friendId, username: friend?.username ?? "Unknown", avatar: friend?.avatar ?? null };
    });

  const pendingReceived = requests
    .filter((r) => r.toUserId === userId && r.status === "pending")
    .map((r) => {
      const from = users.find((u) => u.id === r.fromUserId);
      return { requestId: r.id, userId: r.fromUserId, username: from?.username ?? "Unknown", avatar: from?.avatar ?? null };
    });

  const pendingSent = requests
    .filter((r) => r.fromUserId === userId && r.status === "pending")
    .map((r) => {
      const to = users.find((u) => u.id === r.toUserId);
      return { requestId: r.id, userId: r.toUserId, username: to?.username ?? "Unknown", avatar: to?.avatar ?? null };
    });

  res.json({ friends, pendingReceived, pendingSent });
});

router.post("/request", authenticate, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { username } = req.body as { username?: string };
  if (!username) {
    res.status(400).json({ error: "username required" });
    return;
  }
  const users = readStore<StoredUser>("users");
  const target = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (target.id === userId) {
    res.status(400).json({ error: "Cannot add yourself" });
    return;
  }
  const existing = findOne<FriendRequest>("friend_requests", (r) =>
    ((r.fromUserId === userId && r.toUserId === target.id) ||
      (r.fromUserId === target.id && r.toUserId === userId)) &&
    r.status !== "rejected"
  );
  if (existing) {
    res.status(409).json({ error: "Friend request already exists" });
    return;
  }
  const request: FriendRequest = {
    id: uuidv4(),
    fromUserId: userId,
    toUserId: target.id,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  insert("friend_requests", request);
  res.json({ success: true, requestId: request.id });
});

router.patch("/:requestId", authenticate, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { requestId } = req.params;
  const { action } = req.body as { action?: string };
  const request = findOne<FriendRequest>("friend_requests", (r) => r.id === requestId);
  if (!request || request.toUserId !== userId) {
    res.status(404).json({ error: "Request not found" });
    return;
  }
  const status = action === "accept" ? "accepted" : "rejected";
  update<FriendRequest>("friend_requests", (r) => r.id === requestId, (r) => ({ ...r, status }));
  res.json({ success: true, status });
});

router.delete("/:requestId", authenticate, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const { requestId } = req.params;
  const request = findOne<FriendRequest>("friend_requests", (r) => r.id === requestId);
  if (!request || (request.fromUserId !== userId && request.toUserId !== userId)) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  update<FriendRequest>("friend_requests", (r) => r.id === requestId, (r) => ({ ...r, status: "rejected" }));
  res.json({ success: true });
});

export default router;
