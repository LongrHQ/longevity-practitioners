import { ObjectId } from "mongodb";
import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { submissionId, content, quizId } = req.body;

    if (!submissionId) {
      return res.status(400).json({ message: "submissionId_missing" });
    }

    const db = await getDb();
    const results = db.collection("results");

    const resultData = {
      submissionId: new ObjectId(submissionId),
      quizId,
      userId: firebaseUser.uid,
      content,
      updatedAt: new Date().toISOString(),
    };

    const result = await results.updateOne(
      { submissionId: new ObjectId(submissionId) },
      { $set: resultData },
      { upsert: true },
    );

    return res.status(201).json({ message: "Result saved successfully", result });
  } catch (err) {
    console.error("Error in /results/create:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
