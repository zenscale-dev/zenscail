import type { NextFunction, Request, Response } from "express";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err.name === "ZodError") {
    res.status(400).json({ error: "Invalid input", details: err.issues });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal error" });
}