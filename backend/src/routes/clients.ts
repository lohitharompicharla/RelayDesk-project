import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import {
  createClient,
  getClientById,
  listClients,
  updateClient,
} from "../services/clientService.js";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  name: z.string().min(2),
  company: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

const updateSchema = createSchema.partial();

router.get("/", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const clients = await listClients(search);
  res.json({ clients });
});

router.get("/:id", async (req, res) => {
  const data = await getClientById(String(req.params.id));
  res.json(data);
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const body = createSchema.parse(req.body);
  const client = await createClient(body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.status(201).json({ client });
});

router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const body = updateSchema.parse(req.body);
  const client = await updateClient(String(req.params.id), body, {
    name: req.user!.name,
    source: "web",
    userId: String(req.user!._id),
  });
  res.json({ client });
});

export default router;
