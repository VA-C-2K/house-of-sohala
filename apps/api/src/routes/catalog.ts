import { Hono } from "hono";
import {
	getLender,
	getLenders,
	getPublicListing,
	getPublicListings,
} from "../controllers/catalog";
import { withCachedDb } from "../middleware/db";
import type { AppEnv } from "../types";

export const catalogRoutes = new Hono<AppEnv>();

catalogRoutes.get("/lenders", withCachedDb, getLenders);
catalogRoutes.get("/lenders/:lenderId", withCachedDb, getLender);
catalogRoutes.get("/listings", withCachedDb, getPublicListings);
catalogRoutes.get("/listings/:listingId", withCachedDb, getPublicListing);
