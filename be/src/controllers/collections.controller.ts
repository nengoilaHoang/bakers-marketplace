import type { Response } from 'express';

import collectionService from '#/services/products/collections.service.js';
import type { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';

import {
	CollectionCreateSchema,
	CollectionUpdateSchema,
} from '#/models/products/collections.model.js';

type IdParams = { id: string };
type SlugParams = { slug: string };

class CollectionController {
	private collectionService = collectionService;

	public getAll = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const onlyActive = req.query.active === 'true';

			const collections = await this.collectionService.getAll(
				req.user.id,
				onlyActive,
			);

			res.status(200).json({ data: collections });
		},
	);

	public getById = asyncHandler(
		async (req: AuthenticatedRequest<IdParams>, res: Response): Promise<void> => {
			const collection = await this.collectionService.getById(
				req.user.id,
				req.params.id,
			);

			if (!collection) {
				res.status(404).json({
					message: 'Không tìm thấy bộ sưu tập.',
				});

				return;
			}

			res.status(200).json({ data: collection });
		},
	);

	public getBySlug = asyncHandler(
		async (req: AuthenticatedRequest<SlugParams>, res: Response): Promise<void> => {
			const collection = await this.collectionService.getBySlug(
				req.user.id,
				req.params.slug,
			);

			if (!collection) {
				res.status(404).json({
					message: 'Không tìm thấy bộ sưu tập.',
				});

				return;
			}

			res.status(200).json({ data: collection });
		},
	);

	public getProducts = asyncHandler(
		async (req: AuthenticatedRequest<IdParams>, res: Response): Promise<void> => {
			const products = await this.collectionService.getProducts(
				req.user.id,
				req.params.id,
			);

			res.status(200).json({ data: products });
		},
	);

	public create = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const input = CollectionCreateSchema.parse(req.body);

			const collection = await this.collectionService.create(
				req.user.id,
				input,
			);

			res.status(201).json({ data: collection });
		},
	);

	public update = asyncHandler(
		async (req: AuthenticatedRequest<IdParams>, res: Response): Promise<void> => {
			const input = CollectionUpdateSchema.parse(req.body);

			const collection = await this.collectionService.update(
				req.user.id,
				req.params.id,
				input,
			);

			if (!collection) {
				res.status(404).json({
					message: 'Không tìm thấy bộ sưu tập.',
				});

				return;
			}

			res.status(200).json({ data: collection });
		},
	);

	public delete = asyncHandler(
		async (req: AuthenticatedRequest<IdParams>, res: Response): Promise<void> => {
			const collection = await this.collectionService.delete(
				req.user.id,
				req.params.id,
			);

			if (!collection) {
				res.status(404).json({
					message: 'Không tìm thấy bộ sưu tập.',
				});

				return;
			}

			res.status(200).json({ data: collection });
		},
	);
}

export default new CollectionController();
