import { Router } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { signToken } from "../lib/auth.js";
import { findOne, insert, update } from "../lib/store.js";
import { authenticate, type AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

interface StoredUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  avatar: string | null;
  googleId: string | null;
  createdAt: string;
}

router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body as { username: string; email: string; password: string };
    if (!username || !email || !password) {
      res.status(400).json({ error: "All fields are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }
    const existing = findOne<StoredUser>("users", (u) => u.email === email.toLowerCase());
    if (existing) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }
    const existingUsername = findOne<StoredUser>("users", (u) => u.username.toLowerCase() === username.toLowerCase());
    if (existingUsername) {
      res.status(400).json({ error: "Username already taken" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user: StoredUser = {
      id: uuidv4(),
      username,
      email: email.toLowerCase(),
      passwordHash,
      avatar: null,
      googleId: null,
      createdAt: new Date().toISOString(),
    };
    insert("users", user);
    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({
      token,
      user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, googleId: null },
    });
  } catch (err) {
    req.log.error({ err }, "register error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }
    const user = findOne<StoredUser>("users", (u) => u.email === email.toLowerCase());
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const token = signToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, googleId: user.googleId },
    });
  } catch (err) {
    req.log.error({ err }, "login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/me", authenticate, (req: AuthRequest, res) => {
  const user = findOne<StoredUser>("users", (u) => u.id === req.userId);
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json({ id: user.id, username: user.username, email: user.email, avatar: user.avatar, googleId: user.googleId });
});

router.get("/google", (req, res) => {
  const clientId = process.env["GOOGLE_CLIENT_ID"];
  const redirectUri = `${process.env["APP_URL"] || "http://localhost:5000"}/api/auth/google/callback`;
  if (!clientId) {
    res.redirect(`/?error=Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.`);
    return;
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

router.get("/google/callback", async (req, res) => {
  try {
    const { code } = req.query as { code?: string };
    if (!code) {
      res.redirect("/?error=Google auth failed");
      return;
    }
    const clientId = process.env["GOOGLE_CLIENT_ID"];
    const clientSecret = process.env["GOOGLE_CLIENT_SECRET"];
    const redirectUri = `${process.env["APP_URL"] || "http://localhost:5000"}/api/auth/google/callback`;
    if (!clientId || !clientSecret) {
      res.redirect("/?error=Google OAuth not configured");
      return;
    }
    const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    });
    const tokenData = (await tokenResp.json()) as { access_token?: string; id_token?: string };
    if (!tokenData.access_token) {
      res.redirect("/?error=Google auth token exchange failed");
      return;
    }
    const userResp = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = (await userResp.json()) as { sub: string; email: string; name: string; picture?: string };
    let user = findOne<StoredUser>("users", (u) => u.googleId === googleUser.sub);
    if (!user) {
      user = findOne<StoredUser>("users", (u) => u.email === googleUser.email);
      if (user) {
        update<StoredUser>("users", (u) => u.id === user!.id, (u) => ({ ...u, googleId: googleUser.sub, avatar: u.avatar || googleUser.picture || null }));
      } else {
        const newUser: StoredUser = {
          id: uuidv4(),
          username: googleUser.name.replace(/\s+/g, "_").slice(0, 20),
          email: googleUser.email,
          passwordHash: "",
          avatar: googleUser.picture || null,
          googleId: googleUser.sub,
          createdAt: new Date().toISOString(),
        };
        insert("users", newUser);
        user = newUser;
      }
    }
    const token = signToken({ userId: user.id, email: user.email });
    res.redirect(`/?token=${token}`);
  } catch (err) {
    req.log.error({ err }, "google callback error");
    res.redirect("/?error=Google auth failed");
  }
});

export default router;
