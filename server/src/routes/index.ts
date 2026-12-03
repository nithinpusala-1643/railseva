import { Router } from 'express';
import { authRouter } from './auth.routes';
import { trainsRouter } from './trains.routes';
import { bookingsRouter } from './bookings.routes';
import { paymentsRouter } from './payments.routes';
import { pnrRouter } from './pnr.routes';
import { adminRouter } from './admin.routes';
import { miscRouter } from './misc.routes';

export const apiRouter = Router();

apiRouter.use('/', miscRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/trains', trainsRouter);
apiRouter.use('/bookings', bookingsRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/pnr', pnrRouter);
apiRouter.use('/admin', adminRouter);
