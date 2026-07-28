import { Lead } from '../models/Lead.js';

/**
 * GET /leads — newest first, so the UI shows the most recent activity on top.
 */
export async function listLeads(_req, res, next) {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 });
    res.json({ data: leads });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /leads — creates a lead. Unknown fields in the body are ignored so a
 * client cannot set createdAt or _id directly.
 */
export async function createLead(req, res, next) {
  try {
    const { name, email, status } = req.body ?? {};

    const lead = await Lead.create({
      name,
      email,
      // Let the schema default apply when status is omitted or blank.
      ...(status ? { status } : {}),
    });

    res.status(201).json({ data: lead });
  } catch (error) {
    next(error);
  }
}
