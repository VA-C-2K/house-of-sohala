export const lenderKinds = ["shop", "makeup", "feta"] as const;

export const memberRoles = ["owner", "staff"] as const;

export const lenderPlans = ["full", "basic"] as const;

export const planPrices = { shop: 1199, makeup: 699, feta: 599 } as const;

export const freePeriod = {
	months: 3,
	maxMonths: 6,
	leads: 10,
	bookings: 3,
} as const;

export const billDays = { due: 10, creditEnds: 25 } as const;

export const basicLimits = { items: 30, logins: 1 } as const;

export const lenderStatuses = ["pending", "approved", "rejected"] as const;

export const accountLimits = {
	businesses: 5,
	pendingPhotos: 50,
	dailyPhotos: 100,
	members: 10,
} as const;

export const photoLimitBytes = 500 * 1024;

export const jsonLimitBytes = 32 * 1024;
