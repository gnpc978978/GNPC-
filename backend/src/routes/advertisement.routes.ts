import { Router } from "express";
import authMiddleware from "../middleware/auth.middleware";
import { advertisementUpload } from "../middleware/upload.middleware";
import {
  createAdvertisement,
  deleteAdvertisement,
  getAdvertisement,
  getAdvertisements,
  updateAdvertisement,
} from "../controllers/advertisement.controller";

const router = Router();

router.get("/", getAdvertisements);
router.get("/:id", getAdvertisement);
router.post("/", authMiddleware, advertisementUpload.single("banner"), createAdvertisement);
router.put("/:id", authMiddleware, advertisementUpload.single("banner"), updateAdvertisement);
router.delete("/:id", authMiddleware, deleteAdvertisement);

export default router;
