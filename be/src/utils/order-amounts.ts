/** The platform's commission on each order item, in percent of what the item sells for. */
export const PLATFORM_COMMISSION_PERCENT = 5;

export type ItemAmounts = {
	grossAmount: number;
	commissionRate: number;
	commissionAmount: number;
	vendorNetAmount: number;
};

/**
 * What one order item is worth: the sale (unit price × quantity), the platform's commission
 * and what the vendor keeps. Used for normal orders and for the orders of pre-order cycles.
 */
export function calculateItemAmounts(unitPrice: number | string, quantity: number): ItemAmounts {
	const grossAmount = Number(unitPrice) * quantity;
	const commissionRate = PLATFORM_COMMISSION_PERCENT;
	const commissionAmount = Number(((grossAmount * commissionRate) / 100).toFixed(2));
	const vendorNetAmount = Number((grossAmount - commissionAmount).toFixed(2));

	return { grossAmount, commissionRate, commissionAmount, vendorNetAmount };
}
