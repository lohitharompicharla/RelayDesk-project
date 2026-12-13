import mongoose, { Schema, type Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: "owner" | "admin" | "member";
  agencyName: string;
  title: string;
  avatarColor: string;
  mcpApiKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "owner",
    },
    agencyName: { type: String, required: true, trim: true },
    title: { type: String, default: "Founder & Lead" },
    avatarColor: { type: String, default: "#4F46E5" },
    mcpApiKey: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
