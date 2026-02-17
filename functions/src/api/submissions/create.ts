import { ObjectId } from "mongodb";
import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { quizId, submittedAnswers } = req.body || {};

    if (!quizId || !Array.isArray(submittedAnswers)) {
      return res.status(400).json({ message: "quizId and submittedAnswers are required" });
    }

    const db = await getDb();
    const submissions = db.collection("submissions");

    const newId = new ObjectId();
    const baseDoc: any = {
      _id: newId,
      userId: firebaseUser.uid,
      quizId,
      submittedAt: new Date().toISOString(),
      submissionData: { submittedAnswers },
    };

    const result = await submissions.insertOne(baseDoc);
    return res.status(201).json({ submissionId: (result.insertedId ?? newId).toString() });
  } catch (err) {
    const message = (err as any)?.message || "Unknown error";
    console.error("Error creating submission:", message, (err as any)?.stack);
    return res.status(500).json({ message: "server_error", error: message });
  }
}
