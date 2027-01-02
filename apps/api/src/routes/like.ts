import { Hono } from "hono";
import { addLike, getLikes, mergeLikes, removeLike } from "../controllers/like";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitUser } from "../middleware/limits";
import type { AppEnv } from "../types";

export const likeRoutes = new Hono<AppEnv>();

likeRoutes.use(verifyToken, limitUser, withLiveDb, withUser);
likeRoutes.get("/", getLikes);
likeRoutes.post("/", addLike);
likeRoutes.delete("/", removeLike);
likeRoutes.post("/merge", mergeLikes);
