import mongoose, { Schema } from "mongoose";
const identitySchema = new Schema(
  {
    provider: { type: String, enum: ["google", "github"], required: true },
    providerId: { type: String, required: true },
  },
  { _id: false }
);
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String }, 
    emailVerified: { type: Boolean, default: false },
    name: String,
    avatarUrl: String,
    timezone: { type: String, default: "UTC" },
    identities: { type: [identitySchema], default: [] },
  },
  { timestamps: true }
);
userSchema.index(
  { "identities.provider": 1, "identities.providerId": 1 },
  { unique: true, partialFilterExpression: { "identities.providerId": { $exists: true } } }
);
export const User = mongoose.model("User", userSchema);
