import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const db = await getDb();
    const submissions = await db.collection("submissions").find({ userId: firebaseUser.uid }).toArray();

    return res.status(200).json(submissions);
  } catch (err) {
    console.error("Error in /submissions/me:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
