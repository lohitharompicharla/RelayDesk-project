import mongoose, { Schema, type Document } from "mongoose";

export type ActivityEntityType =
  | "project"
  | "task"
  | "milestone"
  | "client"
  | "deliverable"
  | "approval"
  | "system";

export type ActivitySource = "web" | "mcp" | "client_portal" | "system";

export interface IActivityLog extends Document {
  projectId?: mongoose.Types.ObjectId;
  entityType: ActivityEntityType;
  entityId?: string;
  action: string;
  summary: string;
  actorName: string;
  actorSource: ActivitySource;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      index: true,
    },
    entityType: {
      type: String,
      enum: [
        "project",
        "task",
        "milestone",
        "client",
        "deliverable",
        "approval",
        "system",
      ],
      required: true,
    },
    entityId: { type: String },
    action: { type: String, required: true },
    summary: { type: String, required: true },
    actorName: { type: String, default: "System" },
    actorSource: {
      type: String,
      enum: ["web", "mcp", "client_portal", "system"],
      default: "web",
    },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model<IActivityLog>(
  "ActivityLog",
  activityLogSchema
);
