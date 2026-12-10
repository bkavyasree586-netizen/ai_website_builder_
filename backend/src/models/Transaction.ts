import mongoose, { Schema, Document } from 'mongoose';

// TypeScript interface for storing Stripe payment records
export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  planId: string;
  amount: number;
  credits: number;
  isPaid: boolean;
  stripeSessionId?: string;
  createdAt: Date;
}

const TransactionSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    planId: { type: String, required: true },
    amount: { type: Number, required: true },
    credits: { type: Number, required: true },
    isPaid: { type: Boolean, default: false },
    stripeSessionId: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<ITransaction>('Transaction', TransactionSchema);