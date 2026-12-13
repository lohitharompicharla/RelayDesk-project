import crypto from "node:crypto";
import mongoose, { Schema, type Document } from "mongoose";

export type ProjectStatus =
  | "planning"
  | "active"
  | "in_review"
  | "completed"
  | "archived";

export interface IProject extends Document {
  name: string;
  description: string;
  clientId: mongoose.Types.ObjectId;
  status: ProjectStatus;
  startDate: Date;
  deadline: Date;
  budget: number;
  currency: string;
  assignedMembers: string[];
  completionPercentage: number;
  portalToken: string;
  portalEnabled: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["planning", "active", "in_review", "completed", "archived"],
      default: "active",
      index: true,
    },
    startDate: { type: Date, default: () => new Date() },
    deadline: { type: Date, required: true, index: true },
    budget: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR" },
    assignedMembers: { type: [String], default: [] },
    completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
    portalToken: {
      type: String,
      required: true,
      unique: true,
      default: () => `rd_portal_${crypto.randomBytes(16).toString("hex")}`,
    },
    portalEnabled: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Project = mongoose.model<IProject>("Project", projectSchema);
