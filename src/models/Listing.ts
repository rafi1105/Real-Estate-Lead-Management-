import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const listingSchema = new Schema(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    listingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    seoSlug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    listingStatus: {
      type: String,
      enum: ["draft", "published", "paused", "archived"],
      default: "draft",
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    saveCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    inquiryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

listingSchema.index({ listingCode: 1 }, { unique: true });
listingSchema.index({ seoSlug: 1 }, { unique: true });

export type ListingDocument = InferSchemaType<typeof listingSchema>;

export const ListingModel: Model<ListingDocument> =
  (models.Listing as Model<ListingDocument>) ||
  model<ListingDocument>("Listing", listingSchema);
