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
router.get(
	'/orders/:orderId/client-secret',
	paymentController.getOrderPaymentClientSecret,
);
router.post('/setup-intent', paymentController.createSetupIntent);
router.post('/', paymentController.createPaymentMethod);
// Removing a saved card: preview which recurring orders would move to another card, then delete
router.get('/:id/removal-plan', paymentController.getCardRemovalPlan);
router.delete('/:id', paymentController.deletePaymentMethod);

export default router;
