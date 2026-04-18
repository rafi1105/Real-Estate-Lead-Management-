import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const commissionSchema = new Schema(
  {
    transactionId: {
      type: Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
      unique: true,
      index: true,
    },
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    brokerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    grossCommission: {
      type: Number,
      required: true,
      min: 0,
    },
    payoutStatus: {
      type: String,
      enum: ["pending", "approved", "paid", "onHold"],
      default: "pending",
      index: true,
    },
    payoutDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

commissionSchema.index({ agentId: 1, payoutStatus: 1, updatedAt: -1 });

export type CommissionDocument = InferSchemaType<typeof commissionSchema>;

export const CommissionModel: Model<CommissionDocument> =
  (models.Commission as Model<CommissionDocument>) ||
  model<CommissionDocument>("Commission", commissionSchema);
