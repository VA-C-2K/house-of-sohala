import { type Db, type Lender, Op } from "@sohala/db";
import {
	appChannels,
	billDays,
	freePeriod,
	type LenderPlan,
	type PlanInfo,
	planPrices,
} from "@sohala/shared";
import { addDays, indiaDay } from "./availability";
import { notifyLender } from "./notify";

type Plan = Pick<Lender, "plan" | "nextPlan" | "planStartsOn">;

const monthStart = (day: string) => `${day.slice(0, 7)}-01`;

export function addMonths(day: string, count: number) {
	const [year, month, date] = day.split("-").map(Number) as [
		number,
		number,
		number,
	];
	return new Date(Date.UTC(year, month - 1 + count, date))
		.toISOString()
		.slice(0, 10);
}

export const planOn = (
	{ plan, nextPlan, planStartsOn }: Plan,
	day = indiaDay(),
): LenderPlan =>
	nextPlan && planStartsOn && planStartsOn <= day ? nextPlan : plan;

const unpaidSince = () =>
	addDays(indiaDay(), billDays.due - billDays.creditEnds);

export async function findUnpaid({ Fee }: Db, lenderId?: number) {
	const fees = await Fee.findAll({
		attributes: ["lenderId"],
		where: {
			...(lenderId && { lenderId }),
			paidAt: null,
			dueOn: { [Op.lt]: unpaidSince() },
		},
		raw: true,
	});
	return [...new Set(fees.map((fee) => fee.lenderId))];
}

export async function isLocked(db: Db, lenderId: number) {
	if ((await findUnpaid(db, lenderId)).length === 0) return false;
	const lender = await db.Lender.findByPk(lenderId, { rejectOnEmpty: true });
	return planOn(lender) === "full";
}

async function findProgress({ Lead }: Db, lenderId: number, before: Date) {
	const app = { lenderId, channel: [...appChannels] };
	const customers = (match: object) =>
		Lead.count({
			where: { ...app, ...match },
			distinct: true,
			col: "customerId",
		});
	const leads = await customers({ createdAt: { [Op.lt]: before } });
	const bookings = await customers({
		bookedAt: { [Op.lt]: before },
		status: { [Op.ne]: "cancelled" },
	});
	return { leads, bookings };
}

export async function billMonth(db: Db, today: string) {
	if (Number(today.slice(8)) > 3) return 0;
	const start = monthStart(today);
	const month = addMonths(start, -1);
	const { Lender, Fee } = db;
	const lenders = await Lender.findAll({
		where: {
			approvedAt: { [Op.ne]: null },
			status: { [Op.ne]: "rejected" },
			isDemo: false,
		},
	});
	const billed = await Fee.findAll({
		attributes: ["lenderId"],
		where: { month },
		raw: true,
	});
	const done = new Set(billed.map(({ lenderId }) => lenderId));
	const before = new Date(`${month}T00:00:00+05:30`);
	let made = 0;
	for (const lender of lenders) {
		if (done.has(lender.id) || planOn(lender, month) !== "full") continue;
		const approved = indiaDay(lender.approvedAt as Date);
		if (addMonths(approved, freePeriod.months) > month) continue;
		if (addMonths(approved, freePeriod.maxMonths) > month) {
			const { leads, bookings } = await findProgress(db, lender.id, before);
			if (leads < freePeriod.leads && bookings < freePeriod.bookings) continue;
		}
		const fee = {
			lenderId: lender.id,
			month,
			amount: planPrices[lender.kind],
			dueOn: addDays(start, billDays.due - 1),
		};
		await Fee.bulkCreate([fee], { ignoreDuplicates: true });
		const note = {
			type: "fee_due",
			body: `Your plan fee of ₹${fee.amount} is due on ${fee.dueOn}`,
			link: "plan",
			values: { amount: fee.amount, date: fee.dueOn },
		};
		await notifyLender(db, lender.id, note, ["owner"]);
		made += 1;
	}
	return made;
}

export async function findPlan(db: Db, lenderId: number): Promise<PlanInfo> {
	const lender = await db.Lender.findByPk(lenderId, { rejectOnEmpty: true });
	const today = indiaDay();
	const approved = lender.approvedAt ? indiaDay(lender.approvedAt) : null;
	const isWaiting = !!lender.planStartsOn && lender.planStartsOn > today;
	const fees = await db.Fee.findAll({
		where: { lenderId },
		order: [["month", "DESC"]],
		limit: 24,
		raw: true,
	});
	return {
		plan: planOn(lender),
		nextPlan: isWaiting ? lender.nextPlan : null,
		startsOn: isWaiting ? lender.planStartsOn : null,
		price: planPrices[lender.kind],
		free: approved
			? {
					from: approved,
					atLeastUntil: addMonths(approved, freePeriod.months),
					atMostUntil: addMonths(approved, freePeriod.maxMonths),
					...(await findProgress(db, lenderId, new Date())),
				}
			: null,
		locked: await isLocked(db, lenderId),
		fees: fees.map(({ id, month, amount, dueOn, paidAt }) => ({
			id,
			month,
			amount,
			dueOn,
			paidAt: paidAt ? new Date(paidAt).toISOString() : null,
		})),
	};
}

export async function changePlan(db: Db, lenderId: number, plan: LenderPlan) {
	const isUnpaid = (await findUnpaid(db, lenderId)).length > 0;
	return db.sequelize.transaction(async (transaction) => {
		const lender = await db.Lender.findByPk(lenderId, {
			lock: transaction.LOCK.NO_KEY_UPDATE,
			transaction,
			rejectOnEmpty: true,
		});
		const today = indiaDay();
		const current = planOn(lender, today);
		if (isUnpaid && plan === "basic" && current === "full") {
			await lender.update(
				{ plan: current, nextPlan: plan, planStartsOn: today },
				{ transaction },
			);
			return true;
		}
		const start = monthStart(today);
		const startsOn = lender.planStartsOn;
		const isWaiting = !!startsOn && startsOn > today;
		if (plan === (isWaiting ? lender.nextPlan : current)) return true;
		const isBilling = Number(today.slice(8)) <= 3;
		const unbilledSince = isBilling ? addMonths(start, -1) : start;
		if (startsOn && !isWaiting && startsOn > unbilledSince) return false;
		await lender.update(
			plan === current
				? { plan: current, nextPlan: null, planStartsOn: null }
				: {
						plan: current,
						nextPlan: plan,
						planStartsOn: addMonths(start, 1),
					},
			{ transaction },
		);
		return true;
	});
}
