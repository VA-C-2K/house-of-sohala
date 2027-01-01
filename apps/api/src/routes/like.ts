import { Hono } from "hono";
import { addLike, getLikes, mergeLikes, removeLike } from "../controllers/like";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitWrites } from "../middleware/limits";
import type { AppEnv } from "../types";

export const likeRoutes = new Hono<AppEnv>();

likeRoutes.use(verifyToken, limitWrites, withLiveDb, withUser);
likeRoutes.get("/", getLikes);
likeRoutes.post("/", addLike);
likeRoutes.delete("/", removeLike);
likeRoutes.post("/merge", mergeLikes);
