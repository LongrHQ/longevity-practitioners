import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = firebaseUser.uid;
    const progressData = req.body;

    if (!progressData || typeof progressData !== "object" || !progressData.lastKnownLocation) {
      return res.status(400).json({ message: "Bad Request: progress data is missing or malformed." });
    }

    const db = await getDb();
    const userProgressCollection = db.collection("userProgress");

    const result = await userProgressCollection.updateOne(
      { userId },
      {
        $set: {
          ...progressData,
          userId,
          lastActiveAt: new Date(),
        },
      },
      { upsert: true },
    );

    return res.status(200).json({ success: true, result });
  } catch (err) {
    const message = (err as any)?.message || "Unknown error";
    console.error("Error updating user progress:", message, (err as any)?.stack);
    return res.status(500).json({ message: "Server error", error: message });
  }
}
