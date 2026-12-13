import mongoose, { Schema, type Document } from "mongoose";

export type DeliverableType =
  | "client_update"
  | "design"
  | "code"
  | "document"
  | "deployment";

export type DeliverableStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "changes_requested";

export interface IDeliverable extends Document {
  projectId: mongoose.Types.ObjectId;
  milestoneId?: mongoose.Types.ObjectId;
  title: string;
  description: string;
  linkUrl?: string;
  type: DeliverableType;
  status: DeliverableStatus;
  submittedBy: string;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const deliverableSchema = new Schema<IDeliverable>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    milestoneId: {
      type: Schema.Types.ObjectId,
      ref: "Milestone",
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    linkUrl: { type: String, trim: true },
    type: {
      type: String,
      enum: ["client_update", "design", "code", "document", "deployment"],
      default: "client_update",
    },
    status: {
      type: String,
      enum: ["draft", "pending_approval", "approved", "changes_requested"],
      default: "draft",
    },
    submittedBy: { type: String, default: "Agency Team" },
    submittedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

export const Deliverable = mongoose.model<IDeliverable>(
  "Deliverable",
  deliverableSchema
);
