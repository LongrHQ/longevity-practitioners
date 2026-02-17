import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const db = await getDb();
    const userProgressCollection = db.collection("userProgress");

    const progress = await userProgressCollection.findOne({ userId: firebaseUser.uid });

    if (!progress) {
      return res.status(404).json({ message: "No progress found for this user." });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _id, ...progressWithoutId } = progress;
    return res.status(200).json(progressWithoutId);
  } catch (err) {
    const message = (err as any)?.message || "Unknown error";
    console.error("Error fetching user progress:", message, (err as any)?.stack);
    return res.status(500).json({ message: "Server error", error: message });
  }
}
