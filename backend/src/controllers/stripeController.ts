import type { Request, Response } from 'express';
import Stripe from 'stripe';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Transaction from '../models/Transaction.js';

// Initialize Stripe SDK with secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-01-27.acacia' as any,
});

// 1. CREATE STRIPE CHECKOUT SESSION
export const createCheckoutSession = async (req: AuthRequest, res: Response) => {
  try {
    const { planId, credits, amount } = req.body;
    const userId = req.user?.id;

    if (!planId || !credits || !amount) {
      return res.status(400).json({ message: 'Missing plan parameters' });
    }

    // Create pending Transaction record in MongoDB
    const transaction = await Transaction.create({
      userId,
      planId,
      amount,
      credits,
      isPaid: false,
    });

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
     
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `AI Generation Credits (${credits} Credits)`,
            },
            unit_amount: amount * 100, // Amount in cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.CLIENT_URL}/pricing?success=true`,
      cancel_url: `${process.env.CLIENT_URL}/pricing?canceled=true`,
      metadata: {
        userId: userId!,
        credits: credits.toString(),
        transactionId: transaction._id.toString(),
      },
    });

    // Save Stripe session ID to transaction document
    transaction.stripeSessionId = session.id;
    await transaction.save();

    res.json({ url: session.url });
  } catch (error: any) {
    console.error('Stripe Checkout Error:', error);
    res.status(500).json({ message: error.message || 'Stripe error' });
  }
};

// 2. STRIPE WEBHOOK LISTENER (AUTOMATICALLY ADDS CREDITS IN MONGODB)
export const stripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    // Verify Stripe webhook signature with raw request body
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
  } catch (err: any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle successful checkout event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const creditsAdded = parseInt(session.metadata?.credits || '0', 10);
    const transactionId = session.metadata?.transactionId;

    if (userId && creditsAdded > 0) {
      // 🚀 Increments credits in MongoDB document using $inc operator
      await User.findByIdAndUpdate(userId, {
        $inc: { credits: creditsAdded },
      });

      // Update Transaction status in MongoDB
      if (transactionId) {
        await Transaction.findByIdAndUpdate(transactionId, { isPaid: true });
      }
    }
  }

  res.json({ received: true });
};