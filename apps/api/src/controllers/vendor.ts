import { vendorListQuerySchema } from "@sohala/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import { listApprovedVendors } from "../services/vendor";

export async function getVendors(request: FastifyRequest, reply: FastifyReply) {
	const query = vendorListQuerySchema.safeParse(request.query);
	if (!query.success) {
		return reply.code(400).send({ message: "Invalid category" });
	}
	return listApprovedVendors(query.data);
}
