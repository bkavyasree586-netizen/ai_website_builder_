import mongoose, { Schema, Document } from 'mongoose';

// TypeScript interface defining AI Chat Prompt history
export interface IConversation extends Document {
  projectId: mongoose.Types.ObjectId;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

// Mongoose schema for saving prompt chat history inside project workspace
const ConversationSchema: Schema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);

export default mongoose.model<IConversation>('Conversation', ConversationSchema);