import type { Db } from "@sohala/db";
import type { VendorListQuery } from "@sohala/shared";

export function listApprovedVendors(
	{ Vendor }: Db,
	{ category }: VendorListQuery,
) {
	return Vendor.findAll({
		attributes: ["id", "name", "category", "area", "phone"],
		where: { status: "approved", ...(category && { category }) },
		order: [["name", "ASC"]],
	});
}
