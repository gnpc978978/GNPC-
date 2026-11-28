import { Request, Response } from "express";
import mongoose from "mongoose";
import Advertisement from "../models/Advertisement";
import { deleteCloudinaryAssets } from "../utils/cloudinaryCleanup";

const sendError = (res: Response, error: unknown, fallback: string) => {
  const isValidationError =
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError;

  if (!isValidationError) {
    console.error(fallback, error);
  }

  return res.status(isValidationError ? 400 : 500).json({
    success: false,
    message: isValidationError && error instanceof Error ? error.message : fallback,
  });
};

export const getAdvertisements = async (req: Request, res: Response) => {
  try {
    const filter =
      req.query.public === "true"
        ? (() => {
            // Date-only campaign fields should remain active for the whole
            // end date, including when the API server runs in UTC.
            const today = new Date();
            today.setUTCHours(0, 0, 0, 0);
            return {
              status: "Active",
              startDate: { $lte: today },
              endDate: { $gte: today },
            };
          })()
        : {};

    const data = await Advertisement.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error, "Unable to load advertisements.");
  }
};

export const getAdvertisement = async (req: Request, res: Response) => {
  try {
    const data = await Advertisement.findById(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Advertisement not found." });
    }
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error, "Unable to load this advertisement.");
  }
};

export const createAdvertisement = async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Banner image is required." });
  }

  try {
    const data = await Advertisement.create({
      ...req.body,
      banner: req.file.path,
    });
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return sendError(res, error, "Unable to create this advertisement.");
  }
};

export const updateAdvertisement = async (req: Request, res: Response) => {
  try {
    const existing = await Advertisement.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Advertisement not found." });
    }

    const update = {
      ...req.body,
      ...(req.file ? { banner: req.file.path } : {}),
    };

    const data = await Advertisement.findByIdAndUpdate(
      req.params.id,
      update,
      { returnDocument: "after", runValidators: true }
    );

    if (req.file && existing.banner !== data?.banner) {
      await deleteCloudinaryAssets([existing.banner]);
    }

    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error, "Unable to update this advertisement.");
  }
};

export const deleteAdvertisement = async (req: Request, res: Response) => {
  try {
    const data = await Advertisement.findByIdAndDelete(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Advertisement not found." });
    }

    await deleteCloudinaryAssets([data.banner]);
    return res.json({ success: true });
  } catch (error) {
    return sendError(res, error, "Unable to delete this advertisement.");
  }
};
