import mongoose from "mongoose";
import { connectMongo } from "../db/mongo.js";
import { User } from "../models/user.models.js";

await connectMongo();
await User.syncIndexes(); 

const emails = ["t1@example.com", "t2@example.com", "t3@example.com"];
await User.deleteMany({ email: { $in: emails } });

const a = await User.create({
  email: emails[0],
  emailVerified: true,
  identities: [{ provider: "google", providerId: "123" }],
});
console.log("saved:", a.toObject());

try {
  await User.create({ email: emails[1], identities: [{ provider: "google", providerId: "123" }] });
  console.log("PROBLEM: duplicate Google id was accepted");
} catch (e: any) {
  console.log("good: duplicate Google id rejected (code", e.code + ")");
}

await User.create({ email: emails[1] });
await User.create({ email: emails[2] });
console.log("good: two users with no identities can coexist");

await User.deleteMany({ email: { $in: emails } });
await mongoose.disconnect();