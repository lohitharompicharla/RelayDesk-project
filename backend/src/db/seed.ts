import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { Client } from "../models/Client.js";
import { Project } from "../models/Project.js";
import { Milestone } from "../models/Milestone.js";
import { Task } from "../models/Task.js";
import { Deliverable } from "../models/Deliverable.js";
import { Approval } from "../models/Approval.js";
import { ActivityLog } from "../models/ActivityLog.js";

export async function ensureDemoSeeded(): Promise<{ seeded: boolean }> {
  const demoOwnerEmail = process.env.DEMO_OWNER_EMAIL?.trim();
  const demoOwnerPassword = process.env.DEMO_OWNER_PASSWORD;
  const existingUser = demoOwnerEmail
    ? await User.findOne({ email: demoOwnerEmail })
    : await User.findOne().select("_id");
  if (existingUser) {
    return { seeded: false };
  }
  if (!demoOwnerEmail || !demoOwnerPassword) {
    throw new Error(
      "Set DEMO_OWNER_EMAIL and DEMO_OWNER_PASSWORD to seed the development demo account",
    );
  }

  const passwordHash = await bcrypt.hash(demoOwnerPassword, 10);
  const demoUser = await User.create({
    name: "RelayDesk Demo Owner",
    email: demoOwnerEmail,
    passwordHash,
    role: "owner",
    agencyName: "RelayDesk Studio",
    title: "Founder & Product Lead",
    avatarColor: "#4F46E5",
    mcpApiKey: env.mcpApiKey,
  });

  const now = new Date();
  const daysFromNow = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // 3 Sample Clients
  const [finpulse, greenleaf, meridian] = await Client.create([
    {
      name: "Arjun Mehta",
      company: "FinPulse Technologies",
      email: "arjun@finpulse.in",
      phone: "+91 98201 44120",
      industry: "Fintech SaaS",
      website: "https://finpulse.in",
      notes: "Priority retainer client. Weekly sprint demos every Friday.",
      status: "active",
      createdBy: demoUser._id,
    },
    {
      name: "Meera Nair",
      company: "GreenLeaf Organics",
      email: "meera@greenleaforganics.co",
      phone: "+91 97412 88910",
      industry: "D2C & Wellness",
      website: "https://greenleaforganics.co",
      notes: "Brand refresh + customer portal analytics.",
      status: "active",
      createdBy: demoUser._id,
    },
    {
      name: "Vikram Rao",
      company: "Meridian Logistics",
      email: "vikram.rao@meridianlogistics.com",
      phone: "+91 99104 33219",
      industry: "Supply Chain & B2B",
      website: "https://meridianlogistics.com",
      notes: "Completed Q4 operations dashboard rollout.",
      status: "active",
      createdBy: demoUser._id,
    },
  ]);

  // 3 Sample Projects
  const [p1, p2, p3] = await Project.create([
    {
      name: "FinPulse Customer Onboarding Portal",
      description:
        "Design and build a streamlined KYB onboarding portal with real-time document verification status and client notifications.",
      clientId: finpulse._id,
      status: "active",
      startDate: daysFromNow(-21),
      deadline: daysFromNow(18),
      budget: 145000,
      currency: "INR",
      assignedMembers: ["Lohitha Rompicherla", "Ananya Sharma", "Rohan Verma"],
      completionPercentage: 60,
      portalToken: randomBytes(32).toString("hex"),
      portalEnabled: true,
      createdBy: demoUser._id,
    },
    {
      name: "GreenLeaf Brand Identity & Growth Campaign",
      description:
        "Complete visual identity overhaul, packaging guidelines, and Q1 digital launch assets.",
      clientId: greenleaf._id,
      status: "in_review",
      startDate: daysFromNow(-30),
      deadline: daysFromNow(7),
      budget: 85000,
      currency: "INR",
      assignedMembers: ["Lohitha Rompicherla", "Kiran Patel"],
      completionPercentage: 75,
      portalToken: randomBytes(32).toString("hex"),
      portalEnabled: true,
      createdBy: demoUser._id,
    },
    {
      name: "Meridian Fleet Analytics Dashboard",
      description:
        "Executive telemetry dashboard tracking route efficiency, dispatch SLAs, and regional hub performance.",
      clientId: meridian._id,
      status: "completed",
      startDate: daysFromNow(-55),
      deadline: daysFromNow(-5),
      budget: 120000,
      currency: "INR",
      assignedMembers: ["Lohitha Rompicherla", "Rohan Verma"],
      completionPercentage: 100,
      portalToken: randomBytes(32).toString("hex"),
      portalEnabled: true,
      createdBy: demoUser._id,
    },
  ]);

  // Milestones
  const [m1, m2, m3, m4, m5, m6] = await Milestone.create([
    {
      projectId: p1._id,
      title: "Information Architecture & Wireframes",
      description: "Complete onboarding flow map and clickable Figma prototype.",
      deadline: daysFromNow(-7),
      status: "completed",
      order: 1,
      completedAt: daysFromNow(-8),
    },
    {
      projectId: p1._id,
      title: "Frontend Portal & Verification UI",
      description: "Build responsive multi-step KYB forms and upload states.",
      deadline: daysFromNow(6),
      status: "in_progress",
      order: 2,
    },
    {
      projectId: p1._id,
      title: "API Integration & Security QA",
      description: "Connect webhook handlers, audit logs, and run UAT.",
      deadline: daysFromNow(16),
      status: "pending",
      order: 3,
    },
    {
      projectId: p2._id,
      title: "Visual System & Typography",
      description: "Brand color system, logo lockups, and packaging templates.",
      deadline: daysFromNow(-10),
      status: "completed",
      order: 1,
      completedAt: daysFromNow(-11),
    },
    {
      projectId: p2._id,
      title: "Campaign Assets & Launch Kit",
      description: "Social templates, email headers, and hero visual suite.",
      deadline: daysFromNow(4),
      status: "in_progress",
      order: 2,
    },
    {
      projectId: p3._id,
      title: "Production Rollout & Handover",
      description: "Final deployment, training docs, and SLA sign-off.",
      deadline: daysFromNow(-5),
      status: "completed",
      order: 1,
      completedAt: daysFromNow(-6),
    },
  ]);

  // Tasks (including 1 overdue task so dashboard Overdue Tasks metric is real and meaningful)
  await Task.create([
    {
      projectId: p1._id,
      milestoneId: m1._id,
      title: "Finalize KYB step-by-step user flow",
      description: "Map edge cases for sole proprietors vs private limited companies.",
      status: "Completed",
      priority: "high",
      assignee: "Ananya Sharma",
      deadline: daysFromNow(-10),
      order: 1,
    },
    {
      projectId: p1._id,
      milestoneId: m2._id,
      title: "Implement document upload & preview drawer",
      description: "Support PDF/PNG uploads with client-side size validation.",
      status: "Completed",
      priority: "high",
      assignee: "Rohan Verma",
      deadline: daysFromNow(-2),
      order: 2,
    },
    {
      projectId: p1._id,
      milestoneId: m2._id,
      title: "Build compliance checklist review screen",
      description: "Show real-time status badges for GST, PAN, and bank proofs.",
      status: "In Progress",
      priority: "urgent",
      assignee: "Lohitha Rompicherla",
      deadline: daysFromNow(3),
      order: 3,
    },
    {
      projectId: p1._id,
      milestoneId: m2._id,
      title: "Fix mobile stepper alignment on iOS Safari",
      description: "Header overlap reported during internal QA pass.",
      status: "In Review",
      priority: "medium",
      assignee: "Ananya Sharma",
      deadline: daysFromNow(-1), // Overdue task for realistic metrics
      order: 4,
    },
    {
      projectId: p1._id,
      milestoneId: m3._id,
      title: "Write webhook retry and signature verification tests",
      description: "Ensure idempotent status transitions for verification callbacks.",
      status: "To Do",
      priority: "high",
      assignee: "Rohan Verma",
      deadline: daysFromNow(11),
      order: 5,
    },
    {
      projectId: p2._id,
      milestoneId: m4._id,
      title: "Deliver final brand book & color tokens",
      description: "Export SVG assets and Figma variables.",
      status: "Completed",
      priority: "high",
      assignee: "Kiran Patel",
      deadline: daysFromNow(-12),
      order: 1,
    },
    {
      projectId: p2._id,
      milestoneId: m5._id,
      title: "Design 12 launch social & ad variations",
      description: "Prepare Instagram, LinkedIn, and display ad formats.",
      status: "Completed",
      priority: "medium",
      assignee: "Kiran Patel",
      deadline: daysFromNow(-1),
      order: 2,
    },
    {
      projectId: p2._id,
      milestoneId: m5._id,
      title: "Incorporate client feedback on hero banner copy",
      description: "Wait for Meera's sign-off on tagline variation B.",
      status: "In Review",
      priority: "high",
      assignee: "Lohitha Rompicherla",
      deadline: daysFromNow(2),
      order: 3,
    },
    {
      projectId: p2._id,
      milestoneId: m5._id,
      title: "Export print-ready packaging dielines",
      description: "300 DPI CMYK export for vendor.",
      status: "Completed",
      priority: "medium",
      assignee: "Kiran Patel",
      deadline: daysFromNow(4),
      order: 4,
    },
    {
      projectId: p3._id,
      milestoneId: m6._id,
      title: "Deploy telemetry API and handover runbook",
      description: "Production rollout signed off by Meridian ops team.",
      status: "Completed",
      priority: "high",
      assignee: "Rohan Verma",
      deadline: daysFromNow(-6),
      order: 1,
    },
  ]);

  // Deliverables & Approvals
  const [del1, del2, del3] = await Deliverable.create([
    {
      projectId: p1._id,
      milestoneId: m2._id,
      title: "KYB Onboarding Interactive Prototype v2",
      description:
        "Updated interactive Figma & staging preview covering multi-entity upload flows and automated validation prompts.",
      linkUrl: "https://finpulse.in/staging-kyb-v2",
      type: "design",
      status: "pending_approval",
      submittedBy: "Lohitha Rompicherla",
      submittedAt: daysFromNow(-1),
    },
    {
      projectId: p2._id,
      milestoneId: m5._id,
      title: "Q1 Campaign Creative Suite & Tagline Options",
      description:
        "Final hero creatives, product showcase cards, and packaging lockups ready for client review.",
      linkUrl: "https://greenleaforganics.co/preview-kit",
      type: "design",
      status: "pending_approval",
      submittedBy: "Kiran Patel",
      submittedAt: daysFromNow(-2),
    },
    {
      projectId: p3._id,
      milestoneId: m6._id,
      title: "Fleet Analytics Production Release v1.0",
      description:
        "Live telemetry dashboard with role-based access and automated CSV exports.",
      linkUrl: "https://meridianlogistics.com/fleet",
      type: "deployment",
      status: "approved",
      submittedBy: "Rohan Verma",
      submittedAt: daysFromNow(-7),
    },
  ]);

  await Approval.create([
    {
      projectId: p1._id,
      deliverableId: del1._id,
      title: "Approve KYB Onboarding Prototype v2",
      summary:
        "Please review the updated 4-step KYB flow and confirm copy before we lock Sprint 3 API integration.",
      status: "pending",
      requestedBy: "Lohitha Rompicherla",
      requestedAt: daysFromNow(-1),
    },
    {
      projectId: p2._id,
      deliverableId: del2._id,
      title: "Sign off on Q1 Campaign Creative Suite",
      summary:
        "Includes 12 ad creatives and updated hero banner copy. Approval unlocks print vendor handoff.",
      status: "pending",
      requestedBy: "Kiran Patel",
      requestedAt: daysFromNow(-2),
    },
    {
      projectId: p3._id,
      deliverableId: del3._id,
      title: "Final Production Sign-off — Fleet Analytics",
      summary: "Production deployment verified against all Q4 SLA benchmarks.",
      status: "approved",
      requestedBy: "Lohitha Rompicherla",
      requestedAt: daysFromNow(-7),
      decidedBy: "Vikram Rao",
      decidedAt: daysFromNow(-6),
      clientComment:
        "Looks super clean and fast. All regional managers confirmed access works smoothly.",
    },
  ]);

  // Recent Activity Logs
  await ActivityLog.create([
    {
      projectId: p1._id,
      entityType: "approval",
      action: "approval_requested",
      summary:
        'Submitted "Approve KYB Onboarding Prototype v2" for FinPulse Technologies',
      actorName: "Lohitha Rompicherla",
      actorSource: "web",
      createdAt: daysFromNow(-1),
    },
    {
      projectId: p2._id,
      entityType: "approval",
      action: "approval_requested",
      summary:
        'Submitted "Sign off on Q1 Campaign Creative Suite" for GreenLeaf Organics',
      actorName: "Kiran Patel",
      actorSource: "web",
      createdAt: daysFromNow(-2),
    },
    {
      projectId: p1._id,
      entityType: "task",
      action: "task_updated",
      summary:
        'Updated task "Implement document upload & preview drawer" (status: In Progress → Completed)',
      actorName: "Rohan Verma",
      actorSource: "web",
      createdAt: daysFromNow(-2),
    },
    {
      projectId: p3._id,
      entityType: "approval",
      action: "approval_approved",
      summary:
        'Client approved "Final Production Sign-off — Fleet Analytics" (Vikram Rao)',
      actorName: "Vikram Rao",
      actorSource: "client_portal",
      createdAt: daysFromNow(-6),
    },
    {
      projectId: p1._id,
      entityType: "milestone",
      action: "milestone_completed",
      summary:
        'Completed milestone "Information Architecture & Wireframes" in FinPulse Customer Onboarding Portal',
      actorName: "Lohitha Rompicherla",
      actorSource: "web",
      createdAt: daysFromNow(-8),
    },
  ]);

  console.log("[Seed] Demo agency workspace seeded successfully");
  return { seeded: true };
}
