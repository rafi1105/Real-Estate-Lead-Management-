import { type InferSchemaType, Model, Schema, model, models } from "mongoose";

const addressSchema = new Schema(
  {
    line1: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    country: { type: String, required: true, trim: true },
    postalCode: { type: String, trim: true },
    neighborhood: { type: String, trim: true },
    landmark: { type: String, trim: true },
  },
  { _id: false },
);

const mediaSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ["image", "video", "floorplan", "virtualTour"],
      default: "image",
    },
    alt: { type: String, trim: true },
  },
  { _id: false },
);

const geoSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (value: number[]) => value.length === 2,
        message: "Geo coordinates must have [longitude, latitude].",
      },
    },
  },
  { _id: false },
);

const propertySchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    propertyType: {
      type: String,
      enum: ["apartment", "villa", "house", "office", "land", "shop", "warehouse", "other"],
      required: true,
    },
    purpose: {
      type: String,
      enum: ["buy", "rent", "sell"],
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      trim: true,
    },
    address: {
      type: addressSchema,
      required: true,
    },
    geo: {
      type: geoSchema,
      required: true,
    },
    areaSqft: {
      type: Number,
      min: 0,
    },
    bedrooms: {
      type: Number,
      min: 0,
    },
    bathrooms: {
      type: Number,
      min: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    legalInfo: {
      ownershipStatus: { type: String, trim: true },
      documentStatus: { type: String, trim: true },
      notes: { type: String, trim: true },
    },
    media: {
      type: [mediaSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["draft", "active", "sold", "rented", "archived"],
      default: "draft",
    },
    verified: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
    },
    freshnessScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  },
);

propertySchema.index({ geo: "2dsphere" });
propertySchema.index({
  purpose: 1,
  "address.city": 1,
  price: 1,
  bedrooms: 1,
  status: 1,
});

export type PropertyDocument = InferSchemaType<typeof propertySchema>;

export const PropertyModel: Model<PropertyDocument> =
  (models.Property as Model<PropertyDocument>) ||
  model<PropertyDocument>("Property", propertySchema);
