import mongoose, { Schema, type Document } from "mongoose";

export interface IClient extends Document {
  name: string;
  company: string;
  email: string;
  phone?: string;
  industry?: string;
  website?: string;
  notes?: string;
  status: "active" | "inactive";
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    industry: { type: String, trim: true },
    website: { type: String, trim: true },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Client = mongoose.model<IClient>("Client", clientSchema);
