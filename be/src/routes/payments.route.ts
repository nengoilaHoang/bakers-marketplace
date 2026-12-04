import paymentController from '#/controllers/payments.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import e from 'express';

const router = e.Router();

router.get('/vnpay/return', paymentController.handleVnpayReturn);
router.get('/vnpay/ipn', paymentController.handleVnpIpn);
router.post('/stripe/ipn', paymentController.handleStripeIpn);

router.use(authenMiddleware, validateRole(['ADMIN', 'BAKER', 'CUSTOMER']));

router.get('/', paymentController.getSavedPaymentMethods);
router.get('/fx-rate', paymentController.getFxRate);
router.post('/', paymentController.createPaymentMethod);

export default router;
