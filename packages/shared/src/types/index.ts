import type { z } from "zod";
import type { languages } from "../constants/languages";
import type { vendorCategories, vendorStatuses } from "../constants/vendor";
import type { vendorListQuerySchema } from "../schemas/vendor";

export type Lang = (typeof languages)[number];
export type VendorCategory = (typeof vendorCategories)[number];
export type VendorStatus = (typeof vendorStatuses)[number];
export type VendorListQuery = z.infer<typeof vendorListQuerySchema>;
