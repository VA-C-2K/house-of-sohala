import { Hono } from "hono";
import { getPhoto } from "../controllers/photo";
import type { AppEnv } from "../types";

export const photoRoutes = new Hono<AppEnv>();

photoRoutes.get("/:lenderId/:name", getPhoto);
