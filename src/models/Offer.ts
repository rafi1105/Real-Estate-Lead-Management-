import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const timelineEventSchema = new Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    note: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);

const documentSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const negotiationEventSchema = new Schema(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    price: {
      type: Number,
      min: 0,
    },
    message: {
      type: String,
      trim: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const offerSchema = new Schema(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    offeredPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      trim: true,
    },
    contingencies: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["submitted", "countered", "accepted", "rejected", "withdrawn"],
      default: "submitted",
      index: true,
    },
    timeline: {
      type: [timelineEventSchema],
      default: [],
    },
    documents: {
      type: [documentSchema],
      default: [],
    },
    negotiationHistory: {
      type: [negotiationEventSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

offerSchema.index({ propertyId: 1, status: 1 });

export type OfferDocument = InferSchemaType<typeof offerSchema>;

export const OfferModel: Model<OfferDocument> =
  (models.Offer as Model<OfferDocument>) || model<OfferDocument>("Offer", offerSchema);
