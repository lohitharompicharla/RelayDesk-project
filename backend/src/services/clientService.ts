import mongoose from "mongoose";
import { Client } from "../models/Client.js";
import { Project } from "../models/Project.js";
import { logActivity, type ActorContext } from "./activityService.js";

export class ServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function listClients(search?: string) {
  const query: Record<string, unknown> = {};
  if (search?.trim()) {
    const rx = new RegExp(search.trim(), "i");
    query.$or = [{ name: rx }, { company: rx }, { email: rx }, { industry: rx }];
  }

  const clients = await Client.find(query).sort({ createdAt: -1 }).lean();
  const projects = await Project.find({}, "clientId status budget").lean();

  const statsMap = new Map<
    string,
    { totalProjects: number; activeProjects: number; totalBudget: number }
  >();

  for (const p of projects) {
    const key = String(p.clientId);
    const current = statsMap.get(key) || {
      totalProjects: 0,
      activeProjects: 0,
      totalBudget: 0,
    };
    current.totalProjects += 1;
    if (p.status === "active" || p.status === "in_review") {
      current.activeProjects += 1;
    }
    current.totalBudget += p.budget || 0;
    statsMap.set(key, current);
  }

  return clients.map((c) => ({
    ...c,
    stats: statsMap.get(String(c._id)) || {
      totalProjects: 0,
      activeProjects: 0,
      totalBudget: 0,
    },
  }));
}

export async function getClientById(id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid client ID", 400);
  }
  const client = await Client.findById(id).lean();
  if (!client) {
    throw new ServiceError("Client not found", 404);
  }
  const projects = await Project.find({ clientId: client._id })
    .sort({ createdAt: -1 })
    .lean();

  return { client, projects };
}

export async function resolveClient(
  clientRef: string,
  options?: { autoCreate?: boolean; actor?: ActorContext }
) {
  const trimmed = clientRef.trim();
  if (!trimmed) {
    throw new ServiceError("Client identifier or name is required", 400);
  }

  if (mongoose.isValidObjectId(trimmed)) {
    const byId = await Client.findById(trimmed);
    if (!byId) {
      throw new ServiceError(`Client not found for ID: ${trimmed}`, 404);
    }
    return byId;
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx = new RegExp(`^${escaped}$`, "i");
  const existing = await Client.findOne({
    $or: [{ company: rx }, { name: rx }],
  });

  if (existing) {
    return existing;
  }

  if (options?.autoCreate && options.actor) {
    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 24);
    return createClient(
      {
        name: `${trimmed} Contact`,
        company: trimmed,
        email: `contact@${slug || "client"}.com`,
        status: "active",
      },
      options.actor
    );
  }

  throw new ServiceError(`Client "${trimmed}" not found`, 404);
}

export async function createClient(
  input: {
    name: string;
    company: string;
    email: string;
    phone?: string;
    industry?: string;
    website?: string;
    notes?: string;
    status?: "active" | "inactive";
  },
  actor: ActorContext
) {
  const client = await Client.create({
    name: input.name.trim(),
    company: input.company.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim(),
    industry: input.industry?.trim(),
    website: input.website?.trim(),
    notes: input.notes?.trim(),
    status: input.status || "active",
    createdBy:
      actor.userId && mongoose.isValidObjectId(actor.userId)
        ? new mongoose.Types.ObjectId(actor.userId)
        : undefined,
  });

  await logActivity({
    entityType: "client",
    entityId: String(client._id),
    action: "client_created",
    summary: `Added client ${client.company} (${client.name})`,
    actor,
    metadata: { company: client.company, email: client.email },
  });

  return client;
}

export async function updateClient(
  id: string,
  input: Partial<{
    name: string;
    company: string;
    email: string;
    phone: string;
    industry: string;
    website: string;
    notes: string;
    status: "active" | "inactive";
  }>,
  actor: ActorContext
) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Invalid client ID", 400);
  }

  const client = await Client.findByIdAndUpdate(
    id,
    { $set: input },
    { new: true, runValidators: true }
  );

  if (!client) {
    throw new ServiceError("Client not found", 404);
  }

  await logActivity({
    entityType: "client",
    entityId: String(client._id),
    action: "client_updated",
    summary: `Updated client details for ${client.company}`,
    actor,
  });

  return client;
}
