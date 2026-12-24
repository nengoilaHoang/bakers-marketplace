import { Router } from 'express';

import productController from '#/controllers/products.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	handleUploadsByPatterns,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';

const router = Router();

// FE gửi ảnh theo chỉ số (imageFiles.0 … imageFiles.9) để qs ghép lại thành mảng;
// một chữ số nên tối đa 10 ảnh mỗi lần gửi.
const uploadProductImages = handleUploadsByPatterns([
  {
    pattern: /^imageFiles\.\d$/,
    options: { maxCount: 1, filter: availableFilters.IMAGE_ONLY },
  },
]);

// Chỉ vendor sở hữu sản phẩm mới được xem/sửa tồn kho và ngưỡng cảnh báo.
const vendorOnly = [authenMiddleware, validateRole(['VENDOR'])];

// Đặt trước '/:id' để 'search', 'slug' và 'mine' không bị hiểu là id.
router.get('/search', productController.search);
router.get('/mine', ...vendorOnly, productController.getMine);
router.get('/slug/:slug', productController.getBySlug);
router.get('/brand/:brandId', productController.getByBrandId);

router.get('/', productController.getAll);
router.post(
  '/',
  uploadProductImages,
  processMultiform,
  productController.create,
);

router.get('/:id', productController.getById);
router.patch(
  '/:id',
  uploadProductImages,
  processMultiform,
  productController.update,
);
router.delete('/:id', productController.delete);

// media
router.post('/:id/images', productController.addImage);
router.put('/:id/images', productController.reorderImages);
router.delete('/:id/images/:imageId', productController.removeImage);

// notes
router.post('/:id/notes', productController.addNote);
router.patch('/:id/notes/:noteId', productController.updateNote);
router.delete('/:id/notes/:noteId', productController.removeNote);

// tags
router.post('/:id/tags', productController.addTag);
router.patch('/:id/tags/:tagId', productController.updateTag);
router.delete('/:id/tags/:name', productController.removeTag);

// stock
router.get('/:id/stock/history', ...vendorOnly, productController.getStockHistory);
router.patch('/:id/stock', ...vendorOnly, productController.updateStock);
router.post('/:id/stock/adjust', ...vendorOnly, productController.adjustStock);
router.put('/:id/stock/alerts', ...vendorOnly, productController.setAlert);
router.delete(
  '/:id/stock/alerts/:alertType',
  ...vendorOnly,
  productController.removeAlert,
);

// collections: the vendor's own product into one of its own collections
router.post('/:id/collections', ...vendorOnly, productController.assignToCollection);
router.delete(
  '/:id/collections/:collectionId',
  ...vendorOnly,
  productController.removeFromCollection,
);

export default router;
