import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const submissionId = (req.query.submissionId as string) || (req.query.submission_id as string);
    if (!submissionId || typeof submissionId !== "string") {
      return res.status(400).json({ message: "submission_id_required" });
    }

    const db = await getDb();
    const results = db.collection("results");

    const doc = await results.findOne({ submission_id: submissionId });
    if (!doc) return res.status(404).json({ message: "result_not_found" });

    return res.status(200).json(doc);
  } catch (e: any) {
    console.error("Error fetching result:", e?.message || e);
    return res.status(500).json({ message: "server_error" });
  }
}
