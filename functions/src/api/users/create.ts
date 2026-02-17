import { Request, Response } from "express";
import { getDb } from "../../lib/mongodb.js";

export default async function handler(req: Request, res: Response) {
  try {
    const { uid, email, firstName, lastName } = req.body;

    if (!uid || !email) {
      return res.status(400).json({ message: "uid and email are required" });
    }

    const db = await getDb();
    const users = db.collection("users");

    const existingUser = await users.findOne({ email });
    if (existingUser) {
      await users.updateOne({ email }, { $set: { firebase_uid: uid } });
      return res.status(200).json(existingUser);
    }

    const result = await users.insertOne({
      firebase_uid: uid,
      email,
      firstName: firstName || "",
      lastName: lastName || "",
      createdAt: new Date().toISOString(),
    });

    const newUser = await users.findOne({ _id: result.insertedId });
    return res.status(201).json(newUser);
  } catch (err) {
    console.error("Error creating user in DB:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
