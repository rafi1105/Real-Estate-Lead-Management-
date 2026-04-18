import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const milestoneSchema = new Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "overdue"],
      default: "pending",
    },
    dueDate: {
      type: Date,
    },
  },
  { _id: false },
);

const transactionSchema = new Schema(
  {
    offerId: {
      type: Schema.Types.ObjectId,
      ref: "Offer",
      required: true,
      unique: true,
      index: true,
    },
    agreementStatus: {
      type: String,
      enum: ["initiated", "dueDiligence", "financing", "signed", "closed", "cancelled"],
      default: "initiated",
      index: true,
    },
    paymentMilestones: {
      type: [milestoneSchema],
      default: [],
    },
    dueDiligence: {
      status: {
        type: String,
        enum: ["pending", "inProgress", "completed", "failed"],
        default: "pending",
      },
      notes: {
        type: String,
        trim: true,
      },
    },
    closingDate: {
      type: Date,
    },
    finalAmount: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

transactionSchema.index({ agreementStatus: 1 });

export type TransactionDocument = InferSchemaType<typeof transactionSchema>;

export const TransactionModel: Model<TransactionDocument> =
  (models.Transaction as Model<TransactionDocument>) ||
  model<TransactionDocument>("Transaction", transactionSchema);
