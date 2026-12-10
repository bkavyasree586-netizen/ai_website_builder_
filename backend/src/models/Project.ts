import mongoose, { Schema, Document } from 'mongoose';

// TypeScript interface defining Project document structure
export interface IProject extends Document {
  name: string;
  initialPrompt: string;
  currentCode: string;
  currentVersionIndex?: string;
  isPublished: boolean;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose schema definition for Project collection
const ProjectSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    initialPrompt: { type: String, required: true },
    currentCode: { type: String, default: '' }, // Stores current HTML/Tailwind string of the website
    currentVersionIndex: { type: String, default: '' }, // Stores ID of currently active version
    isPublished: { type: Boolean, default: false }, // Controls community gallery visibility
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // References User document
  },
  { timestamps: true }
);

export default mongoose.model<IProject>('Project', ProjectSchema);