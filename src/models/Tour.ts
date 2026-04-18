import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const tourSchema = new Schema(
  {
    leadId: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    requestedSlots: {
      type: [Date],
      default: [],
    },
    confirmedSlot: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["requested", "confirmed", "completed", "cancelled"],
      default: "requested",
      index: true,
    },
    feedback: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

tourSchema.index({ status: 1, agentId: 1 });

tourSchema.index({ confirmedSlot: 1 });

export type TourDocument = InferSchemaType<typeof tourSchema>;

export const TourModel: Model<TourDocument> =
  (models.Tour as Model<TourDocument>) || model<TourDocument>("Tour", tourSchema);
