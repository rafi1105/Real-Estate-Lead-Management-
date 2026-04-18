import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const attachmentSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      trim: true,
    },
    sizeBytes: {
      type: Number,
      min: 0,
    },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    conversationId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["text", "system", "attachment"],
      default: "text",
    },
    body: {
      type: String,
      trim: true,
      default: "",
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    sentAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    readAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

messageSchema.index({ conversationId: 1, sentAt: -1 });
messageSchema.index({ receiverId: 1, readAt: 1, sentAt: -1 });

export type MessageDocument = InferSchemaType<typeof messageSchema>;

export const MessageModel: Model<MessageDocument> =
  (models.Message as Model<MessageDocument>) || model<MessageDocument>("Message", messageSchema);