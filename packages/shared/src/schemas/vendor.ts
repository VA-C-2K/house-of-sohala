import { z } from "zod";
import { vendorCategories } from "../constants/vendor";

export const vendorListQuerySchema = z.object({
	category: z.enum(vendorCategories).optional(),
});
