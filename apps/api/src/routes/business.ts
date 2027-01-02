import { Hono } from "hono";
import {
	getBusiness,
	registerBusiness,
	updateBusiness,
} from "../controllers/business";
import {
	exportBookings,
	importBookings,
	importListings,
} from "../controllers/import";
import {
	cleaningDay,
	getLenderLeads,
	markBooked,
	replyDateChange,
	requestCancel,
	updateJobs,
	updateLead,
} from "../controllers/lender-lead";
import {
	createListing,
	getListings,
	removeListing,
	updateListing,
} from "../controllers/listing";
import { createMember, getMembers, removeMember } from "../controllers/member";
import { createPayment, deletePayment, getDues } from "../controllers/money";
import { removePhoto, uploadPhoto } from "../controllers/photo";
import { getPlan, updatePlan } from "../controllers/plan";
import {
	addBooking,
	cancelBooking,
	closeDay,
	editBooking,
	getRegister,
	updateItem,
} from "../controllers/register";
import { getResult } from "../controllers/result";
import { verifyToken, withUser } from "../middleware/auth";
import { withLiveDb } from "../middleware/db";
import { limitUser } from "../middleware/limits";
import { requirePaid } from "../middleware/paid";
import { requireMember } from "../middleware/roles";
import type { AppEnv } from "../types";

const anyMember = requireMember("owner", "staff");
const ownerOnly = requireMember("owner");

export const businessRoutes = new Hono<AppEnv>();

businessRoutes.use(verifyToken, limitUser, withLiveDb, withUser);
businessRoutes.post("/", registerBusiness);
businessRoutes.get("/:lenderId", anyMember, getBusiness);
businessRoutes.patch("/:lenderId", ownerOnly, updateBusiness);
businessRoutes.get("/:lenderId/listings", anyMember, getListings);
businessRoutes.post(
	"/:lenderId/listings",
	ownerOnly,
	requirePaid,
	createListing,
);
businessRoutes.patch(
	"/:lenderId/listings/:listingId",
	ownerOnly,
	requirePaid,
	updateListing,
);
businessRoutes.delete(
	"/:lenderId/listings/:listingId",
	ownerOnly,
	removeListing,
);
businessRoutes.post("/:lenderId/photos", ownerOnly, requirePaid, uploadPhoto);
businessRoutes.delete("/:lenderId/photos/:name", ownerOnly, removePhoto);
businessRoutes.get("/:lenderId/leads", anyMember, getLenderLeads);
businessRoutes.post("/:lenderId/leads/:leadId", anyMember, updateLead);
businessRoutes.put("/:lenderId/leads/:leadId/jobs", anyMember, updateJobs);
businessRoutes.post(
	"/:lenderId/leads/:leadId/booking",
	anyMember,
	requirePaid,
	markBooked,
);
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
businessRoutes.get("/:lenderId/register", anyMember, getRegister);
businessRoutes.post("/:lenderId/bookings", anyMember, requirePaid, addBooking);
businessRoutes.put("/:lenderId/bookings/:leadId", anyMember, editBooking);
businessRoutes.post(
	"/:lenderId/bookings/:leadId/cancel",
	anyMember,
	cancelBooking,
);
businessRoutes.post(
	"/:lenderId/bookings/:leadId/items/:itemId",
	anyMember,
	updateItem,
);
businessRoutes.post("/:lenderId/closed-days", anyMember, closeDay);
businessRoutes.get("/:lenderId/members", ownerOnly, getMembers);
businessRoutes.post("/:lenderId/members", ownerOnly, requirePaid, createMember);
businessRoutes.delete("/:lenderId/members/:memberId", ownerOnly, removeMember);
businessRoutes.get("/:lenderId/dues", anyMember, getDues);
businessRoutes.post(
	"/:lenderId/bookings/:leadId/payments",
	anyMember,
	createPayment,
);
businessRoutes.delete(
	"/:lenderId/bookings/:leadId/payments/:paymentId",
	ownerOnly,
	deletePayment,
);
businessRoutes.get("/:lenderId/plan", ownerOnly, getPlan);
businessRoutes.put("/:lenderId/plan", ownerOnly, updatePlan);
businessRoutes.post(
	"/:lenderId/listings/import",
	ownerOnly,
	requirePaid,
	importListings,
);
businessRoutes.post(
	"/:lenderId/bookings/import",
	ownerOnly,
	requirePaid,
	importBookings,
);
businessRoutes.get("/:lenderId/bookings/export", ownerOnly, exportBookings);
businessRoutes.get("/:lenderId/results", ownerOnly, getResult);
