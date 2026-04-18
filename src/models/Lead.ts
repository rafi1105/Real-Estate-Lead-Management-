import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const leadSchema = new Schema(
  {
    contact: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },
      phone: {
        type: String,
        trim: true,
      },
    },
    source: {
      type: String,
      enum: ["website", "ads", "referral", "manual"],
      default: "website",
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    assignedAgentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    interestType: {
      type: String,
      enum: ["buy", "rent", "sell"],
      required: true,
    },
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
    },
    preferredLocation: {
      type: String,
      trim: true,
    },
    budgetRange: {
      min: {
        type: Number,
        min: 0,
      },
      max: {
        type: Number,
        min: 0,
      },
      currency: {
        type: String,
        default: "USD",
      },
    },
    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    stage: {
      type: String,
      enum: [
        "new",
        "contacted",
        "qualified",
        "tourPlanned",
        "offerSent",
        "negotiation",
        "closedWon",
        "closedLost",
      ],
      default: "new",
      index: true,
    },
    lastContactAt: {
      type: Date,
    },
    nextFollowUpAt: {
      type: Date,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

leadSchema.index({ stage: 1, assignedAgentId: 1 });

export type LeadDocument = InferSchemaType<typeof leadSchema>;

export const LeadModel: Model<LeadDocument> =
  (models.Lead as Model<LeadDocument>) || model<LeadDocument>("Lead", leadSchema);
