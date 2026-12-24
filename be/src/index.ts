import { errorMiddleware } from '#/middlewares/error.middleware.js';
import orderExpiryService from '#/services/orders/order-expiry.service.js';
import preOrderSchedulerService from '#/services/pre-orders/pre-order-scheduler.service.js';
import stockHistorySchedulerService from '#/services/products/stock-history-scheduler.service.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Request, Response } from 'express';
import ratelimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectRedis, disconnectRedis } from './redis.js';
import router from './routes/index.route.js';

import { startDelivery } from '#/services/notifications/delivery.js';
import { startGateway } from '#/services/notifications/gateway.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(helmet());
app.use((req, res, next) =>
  req.originalUrl === '/api/payments/stripe/ipn'
    ? express.raw({ type: 'application/json' })(req, res, next)
    : express.json()(req, res, next),
);
app.use(cookieParser());

app.use(
  cors({
    origin: getFrontendUrl(),
    credentials: true,
  }),
);

const limit = ratelimit({
  windowMs: 60 * 1000,
  max: 200,
  message: {
    message: 'Bạn thao tác nhanh quá, vui lòng chờ một chút rồi thử lại.',
  },
});
app.use('/', limit);

morgan.token('time', () => {
  const now = new Date();
  return now.toTimeString().split(' ')[0];
});
app.use(morgan('[RES] :time | :method | :url | :status | :response-time ms'));

import db from '#/db/index.js';
import { getFrontendUrl } from './utils/fe-url.js';
app.get('/health', async (req: Request, res: Response) => {
  const checkHealth: boolean = await db.checkConnection();
  if (checkHealth) {
    return res.status(200).json({
      status: 'UP',
      message: 'Kết nối Database thành công!!',
    });
  } else {
    return res.status(503).json({
      status: 'DOWN',
      message: 'Mất kết nối tới Database!',
    });
  }
});

app.set('json replacer', (key: string, value: unknown) => {
  if (value instanceof Map) {
    return Array.from(value.entries());
  }
  return value;
});

app.use('/api', router);

app.use(errorMiddleware);

try {
  await connectRedis();

  const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}/health`);
  });

  // Settles pending orders the vendors did not answer before the deadline
  orderExpiryService.start();
  // Expires, starts and completes pre-orders; creates each cycle's order when its day comes
  preOrderSchedulerService.start();
  // Records a daily stock snapshot at 00:00 for products without sales or edits that day
  stockHistorySchedulerService.start();

  const stopGateway = startGateway(server);
  const stopDelivery = startDelivery();

  const shutdown = async () => {
    stockHistorySchedulerService.stop();
    stopDelivery();
    await stopGateway();
    server.close(async () => {
      await disconnectRedis();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  console.error('Failed to start application:', error);
  process.exit(1);
}
