import mongoose, { Schema, Document } from 'mongoose';

// TypeScript interface defining Version snapshot control
export interface IVersion extends Document {
  projectId: mongoose.Types.ObjectId;
  code: string;
  description: string;
  timestamp: Date;
}

// Mongoose schema for storing code snapshots for rollbacks
const VersionSchema: Schema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    code: { type: String, required: true }, // Complete HTML code snapshot
    description: { type: String, default: 'Snapshot' },
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);

export default mongoose.model<IVersion>('Version', VersionSchema);