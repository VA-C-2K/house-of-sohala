import { Vendor } from "@sohala/db";
import type { VendorListQuery } from "@sohala/shared";

export function listApprovedVendors({ category }: VendorListQuery) {
	return Vendor.findAll({
		attributes: ["id", "name", "category", "area", "phone"],
		where: { status: "approved", ...(category && { category }) },
		order: [["name", "ASC"]],
	});
}
