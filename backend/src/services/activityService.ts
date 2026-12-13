import mongoose from "mongoose";
import {
  ActivityLog,
  type ActivityEntityType,
  type ActivitySource,
} from "../models/ActivityLog.js";

export interface ActorContext {
  name: string;
  source: ActivitySource;
  userId?: string;
}

export async function logActivity(params: {
  projectId?: string | mongoose.Types.ObjectId;
  entityType: ActivityEntityType;
  entityId?: string;
  action: string;
  summary: string;
  actor: ActorContext;
  metadata?: Record<string, unknown>;
}) {
  return ActivityLog.create({
    projectId: params.projectId
      ? new mongoose.Types.ObjectId(String(params.projectId))
      : undefined,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    summary: params.summary,
    actorName: params.actor.name,
    actorSource: params.actor.source,
    metadata: params.metadata,
  });
}

export async function listActivity(filters?: {
  projectId?: string;
  entityType?: string;
  limit?: number;
}) {
  const query: Record<string, unknown> = {};
  if (filters?.projectId && mongoose.isValidObjectId(filters.projectId)) {
    query.projectId = new mongoose.Types.ObjectId(filters.projectId);
  }
  if (filters?.entityType) {
    query.entityType = filters.entityType;
  }

  return ActivityLog.find(query)
    .sort({ createdAt: -1 })
    .limit(Math.min(filters?.limit || 50, 200))
    .populate("projectId", "name")
    .lean();
}
