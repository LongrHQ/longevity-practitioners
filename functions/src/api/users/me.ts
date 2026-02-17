import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const firebaseUser = (req as any).user;
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ message: "Unauthorized: No user credentials" });
    }

    const db = await getDb();
    const users = db.collection("users");

    const user = await users.findOne({ email: firebaseUser.email });

    if (!user) {
      return res.status(404).json({ message: "User not found in database" });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user as any;
    return res.status(200).json(userWithoutPassword);
  } catch (err) {
    console.error("Error in /users/me:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
