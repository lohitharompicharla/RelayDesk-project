import mongoose, { Schema, type Document } from "mongoose";

export type ApprovalStatus = "pending" | "approved" | "changes_requested";

export interface IApproval extends Document {
  projectId: mongoose.Types.ObjectId;
  deliverableId?: mongoose.Types.ObjectId;
  title: string;
  summary: string;
  status: ApprovalStatus;
  requestedBy: string;
  requestedAt: Date;
  decidedBy?: string;
  decidedAt?: Date;
  clientComment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const approvalSchema = new Schema<IApproval>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    deliverableId: {
      type: Schema.Types.ObjectId,
      ref: "Deliverable",
    },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "changes_requested"],
      default: "pending",
      index: true,
    },
    requestedBy: { type: String, default: "Agency Team" },
    requestedAt: { type: Date, default: () => new Date() },
    decidedBy: { type: String, trim: true },
    decidedAt: { type: Date },
    clientComment: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Approval = mongoose.model<IApproval>("Approval", approvalSchema);
