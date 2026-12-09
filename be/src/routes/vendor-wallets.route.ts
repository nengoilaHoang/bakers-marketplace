import { Router } from 'express';

import vendorWalletController from '#/controllers/vendor-wallets.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';

// View Wallet: the vendor's own wallet only (withdrawals are not built)
const router = Router();

router.use(authenMiddleware, validateRole(['VENDOR']));

router.get('/', vendorWalletController.getWallet);
// the orders behind the balances (?status=PENDING|CREDITED&page=&pageSize=), newest first
router.get('/entries', vendorWalletController.getEntries);

export default router;
