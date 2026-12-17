import collectionDAO from '#/daos/products/collections.dao.js';
import productDAO from '#/daos/products/products.dao.js';

import { ConflictError, NotFoundError } from '#/utils/http-errors.js';

import type {
	Collection,
	CollectionRow,
	CollectionCreateInput,
	CollectionUpdateInput,
} from '#/models/products/collections.model.js';
import type { Product } from '#/models/products/products.model.js';

/**
 * A vendor's own collections. Each vendor sees and changes only its collections; another vendor's
 * collection is answered as not found. Storefronts read collection products through the product
 * filters (brand + collection slug), not through here.
 */
class CollectionService {
	private collectionDAO = collectionDAO;
	private productDAO = productDAO;

	public async getAll(
		vendorId: string,
		onlyActive = false,
	): Promise<CollectionRow[]> {
		return this.collectionDAO.getAll(vendorId, onlyActive);
	}

	public async getById(
		vendorId: string,
		id: string,
	): Promise<Collection | null> {
		const collection = await this.collectionDAO.getById(id);

		return collection?.vendorId === vendorId ? collection : null;
	}

	public async getBySlug(
		vendorId: string,
		slug: string,
	): Promise<Collection | null> {
		return this.collectionDAO.getBySlug(vendorId, slug);
	}

	public async getProducts(
		vendorId: string,
		collectionId: string,
	): Promise<Product[]> {
		await this.assertOwner(vendorId, collectionId);

		return this.productDAO.getByCollectionId(collectionId);
	}

	public async create(
		vendorId: string,
		input: CollectionCreateInput,
	): Promise<CollectionRow> {
		if (await this.collectionDAO.isSlugTaken(vendorId, input.slug)) {
			throw new ConflictError(`Đường dẫn “${input.slug}” đã được dùng.`);
		}

		return this.collectionDAO.create({ ...input, vendorId });
	}

	public async update(
		vendorId: string,
		id: string,
		input: CollectionUpdateInput,
	): Promise<CollectionRow | null> {
		if (!(await this.isOwner(vendorId, id))) {
			return null;
		}

		if (
			input.slug &&
			(await this.collectionDAO.isSlugTaken(vendorId, input.slug, id))
		) {
			throw new ConflictError(`Đường dẫn “${input.slug}” đã được dùng.`);
		}

		return this.collectionDAO.update(id, input);
	}

	public async delete(
		vendorId: string,
		id: string,
	): Promise<CollectionRow | null> {
		if (!(await this.isOwner(vendorId, id))) {
			return null;
		}

		return this.collectionDAO.delete(id);
	}

	/** Throws not found unless the collection belongs to this vendor. */
	public async assertOwner(vendorId: string, id: string): Promise<void> {
		if (!(await this.isOwner(vendorId, id))) {
			throw new NotFoundError('Không tìm thấy bộ sưu tập.');
		}
	}

	private async isOwner(vendorId: string, id: string): Promise<boolean> {
		const row = await this.collectionDAO.getRowById(id);

		return row?.vendorId === vendorId;
	}
}

export default new CollectionService();
