import type { Response } from 'express';

import { z } from 'zod';

import asyncHandler from '#/utils/asyncHandler.js';
import { BadRequestError } from '#/utils/http-errors.js';

import vendorApplicationService from '#/services/vendor-applications/vendor-applications.service.js';

import {
	AdminVendorApplicationQuerySchema,
	VendorApplicationCreateSchema,
	VendorApplicationDeclineSchema,
} from '#/models/vendor-applications/vendor-applications.model.js';
import { AuthenticatedRequest } from '#/types/request.types.js';

const IdParamsSchema = z.object({
	id: z.uuidv4(),
});

/**
 * The multipart body carries the text fields as one JSON string in `data`
 * (so digits like a tax code keep their leading zeros) and the files beside it.
 */
function readApplicationData(body: unknown): unknown {
	const raw = (body as { data?: unknown } | undefined)?.data;

	if (typeof raw !== 'string') {
		throw new BadRequestError('Thiếu thông tin đơn đăng ký.', 'INVALID_APPLICATION_DATA');
	}

	try {
		return JSON.parse(raw);
	} catch {
		throw new BadRequestError('Thông tin đơn đăng ký không hợp lệ.', 'INVALID_APPLICATION_DATA');
	}
}

class VendorApplicationController {
	private vendorApplicationService = vendorApplicationService;

	public submit = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const input = VendorApplicationCreateSchema.parse(readApplicationData(req.body));
			const files = Array.isArray(req.files) ? req.files : [];

			const application = await this.vendorApplicationService.submit(req.user.id, input, files);

			res.status(201).json({ data: application });
		},
	);

	public update = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const { id } = IdParamsSchema.parse(req.params);
			const input = VendorApplicationCreateSchema.parse(readApplicationData(req.body));
			const files = Array.isArray(req.files) ? req.files : [];

			const application = await this.vendorApplicationService.update(req.user.id, id, input, files);

			res.status(200).json({ data: application });
		},
	);

	public cancel = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const { id } = IdParamsSchema.parse(req.params);

			const application = await this.vendorApplicationService.cancel(req.user.id, id);

			res.status(200).json({ data: application });
		},
	);

	public getMine = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const applications = await this.vendorApplicationService.getMine(req.user.id);

			res.status(200).json({ data: applications });
		},
	);

	// ---------- admin ----------

	public getPage = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const query = AdminVendorApplicationQuerySchema.parse(req.query);

			const page = await this.vendorApplicationService.getPage(query);

			res.status(200).json(page);
		},
	);

	public getById = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const { id } = IdParamsSchema.parse(req.params);

			const application = await this.vendorApplicationService.getDetail(id);

			res.status(200).json({ data: application });
		},
	);

	public approve = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const { id } = IdParamsSchema.parse(req.params);

			const application = await this.vendorApplicationService.approve(req.user.id, id);

			res.status(200).json({ data: application });
		},
	);

	public decline = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const { id } = IdParamsSchema.parse(req.params);
			const { reason } = VendorApplicationDeclineSchema.parse(req.body);

			const application = await this.vendorApplicationService.decline(req.user.id, id, reason);

			res.status(200).json({ data: application });
		},
	);
}

export default new VendorApplicationController();
