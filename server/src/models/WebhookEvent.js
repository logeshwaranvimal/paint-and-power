import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema(
  {
    provider: { type: String, required: true },
    eventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true },
    payloadHash: { type: String, required: true },
    processedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['processed', 'ignored', 'failed'], default: 'processed' },
  },
  { timestamps: true }
);

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
