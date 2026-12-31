import { Hono } from "hono";
import {
	getBusiness,
	registerBusiness,
	updateBusiness,
} from "../controllers/business";
import {
	cleaningDay,
	getLenderLeads,
	markBooked,
	replyDateChange,
	requestCancel,
	updateLead,
} from "../controllers/lender-lead";
import {
	createListing,
	getListings,
	removeListing,
	updateListing,
} from "../controllers/listing";
import { uploadPhoto } from "../controllers/photo";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitWrites } from "../middleware/limits";
import { requireMember } from "../middleware/roles";
import type { AppEnv } from "../types";

const anyMember = requireMember("owner", "staff");
const ownerOnly = requireMember("owner");

export const businessRoutes = new Hono<AppEnv>();

businessRoutes.use(verifyToken, limitWrites, withLiveDb, withUser);
businessRoutes.post("/", registerBusiness);
businessRoutes.get("/:lenderId", anyMember, getBusiness);
businessRoutes.patch("/:lenderId", ownerOnly, updateBusiness);
businessRoutes.get("/:lenderId/listings", anyMember, getListings);
businessRoutes.post("/:lenderId/listings", ownerOnly, createListing);
businessRoutes.patch(
	"/:lenderId/listings/:listingId",
	ownerOnly,
	updateListing,
);
businessRoutes.delete(
	"/:lenderId/listings/:listingId",
	ownerOnly,
	removeListing,
);
businessRoutes.post("/:lenderId/photos", ownerOnly, uploadPhoto);
businessRoutes.get("/:lenderId/leads", anyMember, getLenderLeads);
businessRoutes.post("/:lenderId/leads/:leadId", anyMember, updateLead);
businessRoutes.post("/:lenderId/leads/:leadId/booking", anyMember, markBooked);
businessRoutes.post(
	"/:lenderId/leads/:leadId/date-change",
	anyMember,
	replyDateChange,
);
businessRoutes.post(
	"/:lenderId/leads/:leadId/cancellation",
	anyMember,
	requestCancel,
);
businessRoutes.post(
	"/:lenderId/leads/:leadId/cleaning",
	anyMember,
	cleaningDay,
);
