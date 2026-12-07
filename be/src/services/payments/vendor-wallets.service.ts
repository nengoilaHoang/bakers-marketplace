import vendorWalletDao, {
	VendorWalletDao,
} from '#/daos/payouts/vendor-wallets.dao.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import type {
	VendorWalletView,
	WalletEntry,
	WalletEntryQuery,
} from '#/models/payouts/payouts.model.js';

/**
 * View Wallet (vendor). The balances follow the orders through the `vendor_wallet_sync` trigger:
 * an approved order adds the vendor's net amount to the pending balance, completing it moves that
 * amount to the balance, and leaving those statuses takes it back out.
 */
export class VendorWalletService {
	constructor(private readonly vendorWalletDao: VendorWalletDao) {}

	public getWallet = async (vendorId: string): Promise<VendorWalletView> => {
		const wallet = await this.vendorWalletDao.getByVendorId(vendorId);

		return {
			balance: wallet?.balance ?? 0,
			pendingBalance: wallet?.pendingBalance ?? 0,
			totalWithdrawn: wallet?.totalWithdrawn ?? 0,
			currency: 'VND',
			updatedAt: wallet?.updatedAt ?? null,
		};
	};

	public getEntries = (vendorId: string, query: WalletEntryQuery): Promise<Paginated<WalletEntry>> =>
		this.vendorWalletDao.getEntries(vendorId, query);
}

const vendorWalletService = new VendorWalletService(vendorWalletDao);
export default vendorWalletService;
