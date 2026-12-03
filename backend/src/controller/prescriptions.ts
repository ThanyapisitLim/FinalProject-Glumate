import type { RequestHandler } from "express";
import { listPrescriptions } from "../model/prescription.js";

export const getPrescriptions: RequestHandler = async (_req, res) => {
  res.json(await listPrescriptions(res.locals.patientId));
};
