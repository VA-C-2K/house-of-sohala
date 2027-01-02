import pg from "pg";
import { type Options, Sequelize } from "sequelize";
import { defineBlockedDay } from "./models/blocked-day";
import { defineBookingRequest } from "./models/booking-request";
import { defineBookingSlot } from "./models/booking-slot";
import { defineDailyCount } from "./models/daily-count";
import { defineFee } from "./models/fee";
import { defineFeedback } from "./models/feedback";
import { defineLead } from "./models/lead";
import { defineLeadItem } from "./models/lead-item";
import { defineLender } from "./models/lender";
import { defineLenderMember } from "./models/lender-member";
import { defineListing } from "./models/listing";
import { defineListingSize } from "./models/listing-size";
import { defineNotification } from "./models/notification";
import { defineNotifyRequest } from "./models/notify-request";
import { defineUser } from "./models/user";

export function createDb(url: string) {
	const options: Options & {
		databaseVersion: string;
		keepDefaultTimezone: boolean;
	} = {
		dialect: "postgres",
		dialectModule: pg,
		logging: false,
		databaseVersion: "15.0.0",
		keepDefaultTimezone: true,
		dialectOptions: { clientMinMessages: "ignore" },
		pool: { max: 1, min: 0 },
	};
	const sequelize = new Sequelize(url, options);
	const BlockedDay = defineBlockedDay(sequelize);
	const BookingRequest = defineBookingRequest(sequelize);
	const BookingSlot = defineBookingSlot(sequelize);
	const DailyCount = defineDailyCount(sequelize);
	const Fee = defineFee(sequelize);
	const Feedback = defineFeedback(sequelize);
	const Lead = defineLead(sequelize);
	const LeadItem = defineLeadItem(sequelize);
	const Lender = defineLender(sequelize);
	const LenderMember = defineLenderMember(sequelize);
	const Listing = defineListing(sequelize);
	const ListingSize = defineListingSize(sequelize);
	const Notification = defineNotification(sequelize);
	const NotifyRequest = defineNotifyRequest(sequelize);
	const User = defineUser(sequelize);

	LenderMember.belongsTo(Lender, { foreignKey: "lenderId", as: "lender" });
	LenderMember.belongsTo(User, { foreignKey: "userId", as: "user" });
	Listing.hasMany(ListingSize, { foreignKey: "listingId", as: "sizes" });
	Listing.belongsTo(Lender, { foreignKey: "lenderId", as: "lender" });
	LeadItem.belongsTo(Lead, { foreignKey: "leadId", as: "lead" });
	BookingSlot.belongsTo(Lead, { foreignKey: "leadId", as: "lead" });
	Lead.hasMany(LeadItem, { foreignKey: "leadId", as: "items" });
	Lead.hasMany(BookingSlot, { foreignKey: "leadId", as: "slots" });
	Lead.hasMany(BookingRequest, { foreignKey: "leadId", as: "requests" });
	Lead.belongsTo(Lender, { foreignKey: "lenderId", as: "lender" });
	Fee.belongsTo(Lender, { foreignKey: "lenderId", as: "lender" });
	Feedback.belongsTo(User, { foreignKey: "userId", as: "user" });
	Feedback.belongsTo(Lender, { foreignKey: "lenderId", as: "lender" });
	Feedback.belongsTo(Listing, { foreignKey: "listingId", as: "listing" });
	LeadItem.belongsTo(Listing, { foreignKey: "listingId", as: "listing" });
	LeadItem.belongsTo(ListingSize, { foreignKey: "listingSizeId", as: "size" });

	const pending: Promise<unknown>[] = [];

	return {
		sequelize,
		pending,
		BlockedDay,
		BookingRequest,
		BookingSlot,
		DailyCount,
		Fee,
		Feedback,
		Lead,
		LeadItem,
		Lender,
		LenderMember,
		Listing,
		ListingSize,
		Notification,
		NotifyRequest,
		User,
	};
}

export type Db = ReturnType<typeof createDb>;
