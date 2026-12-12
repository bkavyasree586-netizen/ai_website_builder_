import type { NextFunction, Request, Response } from 'express';
import Stripe from 'stripe';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';

const CREDIT_PLANS = {
  basic: { credits: 100, amount: 5, name: 'Basic' },
  pro: { credits: 400, amount: 19, name: 'Pro' },
  enterprise: { credits: 1000, amount: 49, name: 'Enterprise' },
} as const;

function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey || /replace|placeholder|your_/i.test(secretKey)) {
    throw new ApiError(503, 'PAYMENTS_UNAVAILABLE', 'Payments are temporarily unavailable.');
  }
  return new Stripe(secretKey, { apiVersion: '2025-01-27.acacia' as any });
}

export const createCheckoutSession = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  let transactionId: string | undefined;
  try {
    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const plan = CREDIT_PLANS[planId as keyof typeof CREDIT_PLANS];
    const userId = req.user?.id;
    if (!plan) {
      return res.status(400).json({ message: 'Choose a valid credit plan.' });
    }
    if (!userId) {
      return res.status(401).json({ message: 'Please sign in to purchase credits.' });
    }
    if (!process.env.CLIENT_URL) {
      throw new ApiError(503, 'PAYMENTS_UNAVAILABLE', 'Payments are temporarily unavailable.');
    }

    const transaction = await Transaction.create({
      userId,
      planId,
      amount: plan.amount,
      credits: plan.credits,
      isPaid: false,
    });
    transactionId = transaction._id.toString();

    const session = await getStripe().checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `AI Generation Credits (${plan.credits} Credits)`,
            },
            unit_amount: plan.amount * 100,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.CLIENT_URL}/pricing?success=true`,
      cancel_url: `${process.env.CLIENT_URL}/pricing?canceled=true`,
      metadata: {
        userId,
        transactionId,
      },
    });

    if (!session.url) {
      throw new ApiError(502, 'PAYMENT_SESSION_FAILED', 'Could not start checkout. Please try again.');
    }

    transaction.stripeSessionId = session.id;
    await transaction.save();
    return res.json({ url: session.url });
  } catch (error) {
    if (transactionId) {
      try {
        await Transaction.findByIdAndDelete(transactionId);
      } catch (cleanupError) {
        console.error('Failed to remove incomplete checkout transaction:', cleanupError);
      }
    }
    return next(error);
  }
};

export const stripeWebhook = async (req: Request, res: Response, next: NextFunction) => {
  const signature = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (
    typeof signature !== 'string' ||
    !webhookSecret ||
    /replace|placeholder|your_/i.test(webhookSecret)
  ) {
    return next(
      new ApiError(400, 'INVALID_PAYMENT_WEBHOOK', 'Payment verification could not be completed.')
    );
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch {
    return next(
      new ApiError(400, 'INVALID_PAYMENT_WEBHOOK', 'Payment verification could not be completed.')
    );
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const transactionId = session.metadata?.transactionId;
      if (!userId || !transactionId || session.payment_status !== 'paid') {
        throw new ApiError(400, 'INVALID_PAYMENT_EVENT', 'Payment could not be verified.');
      }

      const transaction = await Transaction.findOneAndUpdate(
        { _id: transactionId, userId, isPaid: false },
        { $set: { isPaid: true } },
        { new: true }
      );
      if (transaction) {
        const user = await User.findByIdAndUpdate(userId, {
          $inc: { credits: transaction.credits },
        });
        if (!user) {
          await Transaction.findByIdAndUpdate(transaction._id, { $set: { isPaid: false } });
          throw new ApiError(404, 'PAYMENT_ACCOUNT_NOT_FOUND', 'Payment could not be applied.');
        }
      }
    }

    return res.json({ received: true });
  } catch (error) {
    return next(error);
  }
};
