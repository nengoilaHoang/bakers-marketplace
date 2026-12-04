import vendorWalletDao, {
	VendorWalletDao,
} from '#/daos/payouts/vendor-wallets.dao.js';
import type { VendorWallet } from '#/models/payouts/payouts.model.js';
import { BadRequestError } from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';

export class VendorWalletService {
  constructor(private readonly vendorWalletDao: VendorWalletDao) {}

  public getByVendorId = async (
    vendorId: string,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet | null> => {
    return this.vendorWalletDao.getByVendorId(vendorId, trx);
  };

  public addPendingBalance = async (
    vendorId: string,
    amount: number,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestError('Amount must be a positive number.');
    }

    return withTransaction(async (t) => {
      await this.vendorWalletDao.ensureWallet(vendorId, t);
      return this.vendorWalletDao.addPendingBalance(vendorId, amount, t);
    }, trx);
  };

  public confirmPendingBalance = async (
    vendorId: string,
    amount: number,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestError('Amount must be a positive number.');
    }

    return withTransaction(async (t) => {
      await this.vendorWalletDao.ensureWallet(vendorId, t);
      return this.vendorWalletDao.confirmPendingBalance(vendorId, amount, t);
    }, trx);
  };
}

const vendorWalletService = new VendorWalletService(vendorWalletDao);
export default vendorWalletService;
