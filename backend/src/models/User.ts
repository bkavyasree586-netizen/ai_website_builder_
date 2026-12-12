import mongoose, { Schema, Document } from 'mongoose';

// TypeScript interface defining User document structure
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  credits: number;
  totalCreations: number;
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose schema definition for User collection
const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    credits: { type: Number, default: 20 }, // New users start with 20 free generation credits
    totalCreations: { type: Number, default: 0 }, // Tracks number of sites created by user
  },
  { timestamps: true } // Auto-generates createdAt and updatedAt fields
);

export default mongoose.model<IUser>('User', UserSchema);