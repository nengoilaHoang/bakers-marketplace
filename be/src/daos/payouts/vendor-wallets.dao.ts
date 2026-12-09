import database from '#/db/index.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import {
	type VendorWallet,
	type WalletEntry,
	type WalletEntryQuery,
	VendorWalletTableSchema,
} from '#/models/payouts/payouts.model.js';
import type { Knex } from 'knex';

type Money = string | number | null;

const num = (value: Money | undefined): number => Number(value ?? 0);

/** An order's status that puts the vendor's money in the wallet, and which part of it. */
const ENTRY_STATUS_SQL = `CASE o.current_status WHEN 'COMPLETED' THEN 'CREDITED' ELSE 'PENDING' END`;

/**
 * The wallet itself is kept up to date by the `vendor_wallet_sync` trigger on `orders`
 * (migration 20261204100000), so this DAO only reads.
 */
export class VendorWalletDao {
	private readonly tableName = 'vendor_wallets';

	constructor(private readonly knex: Knex) {}

	public getByVendorId = async (vendorId: string, trx?: Knex.Transaction): Promise<VendorWallet | null> => {
		const row = await (trx ?? this.knex)(this.tableName).where({ vendorId }).first();
		return row ? VendorWalletTableSchema.parse(row) : null;
	};

	/**
	 * The orders that brought money into the wallet: one entry per order with the vendor's approved
	 * items, while the order is being delivered (PENDING) or after it was completed (CREDITED).
	 * Newest movement first: completion time for credited orders, approval time for pending ones.
	 */
	public getEntries = async (vendorId: string, query: WalletEntryQuery): Promise<Paginated<WalletEntry>> => {
		// Fixed values only (never user input), written straight into the SQL
		const statuses = query.status === 'PENDING' ? `'APPROVED'` : query.status === 'CREDITED' ? `'COMPLETED'` : `'APPROVED', 'COMPLETED'`;

		const entriesSql = `SELECT o.id AS order_id, o.order_number, ${ENTRY_STATUS_SQL} AS status,
				count(*)::int AS item_count, sum(oi.gross_amount) AS gross_amount,
				sum(oi.commission_amount) AS commission_amount, sum(oi.vendor_net_amount) AS net_amount,
				EXISTS (SELECT 1 FROM pre_order_cycles pc WHERE pc.generated_order_id = o.id) AS from_pre_order,
				(SELECT max(h.timestamp) FROM order_status_histories h
					WHERE h.order_id = o.id AND h.status = o.current_status) AS moved_at
			FROM order_items oi
			JOIN products p ON p.id = oi.product_id
			JOIN orders o ON o.id = oi.order_id
			WHERE p.vendor_id = ? AND oi.status = 'APPROVED' AND o.current_status IN (${statuses})
			GROUP BY o.id`;

		const [count, rows] = await Promise.all([
			this.knex.raw(`SELECT count(*)::int AS total FROM (${entriesSql}) e`, [vendorId]),
			this.knex.raw(
				`SELECT * FROM (${entriesSql}) e
				ORDER BY coalesce(moved_at, '-infinity') DESC, order_id
				LIMIT ? OFFSET ?`,
				[vendorId, query.pageSize, (query.page - 1) * query.pageSize],
			),
		]);

		type Row = Omit<WalletEntry, 'grossAmount' | 'commissionAmount' | 'netAmount'> & {
			grossAmount: Money;
			commissionAmount: Money;
			netAmount: Money;
		};

		return {
			data: (rows.rows as Row[]).map((row) => ({
				...row,
				grossAmount: num(row.grossAmount),
				commissionAmount: num(row.commissionAmount),
				netAmount: num(row.netAmount),
			})),
			pagination: { page: query.page, pageSize: query.pageSize, total: count.rows[0]?.total ?? 0 },
		};
	};
}

const vendorWalletDao = new VendorWalletDao(database.instance);
export default vendorWalletDao;
