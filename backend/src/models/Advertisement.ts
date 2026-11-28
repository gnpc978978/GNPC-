import mongoose, { Schema } from "mongoose";

const advertisementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    sponsor: { type: String, required: true, trim: true },
    banner: { type: String, required: true },
    url: {
      type: String,
      default: "",
      trim: true,
      validate: {
        validator: (value: string) => !value || /^https?:\/\//i.test(value),
        message: "Advertisement links must use http or https.",
      },
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },

    // "inline" is a normal document-flow banner; fixed placements reserve
    // layout space so they do not sit over the site's content.
    displayType: {
      type: String,
      enum: ["inline", "fixed", "popup"],
      default: "inline",
    },
    placement: {
      type: String,
      enum: ["top", "bottom", "left", "right"],
      default: "top",
    },
    width: { type: Number, min: 80, max: 1800, default: 960 },
    height: { type: Number, min: 48, max: 900, default: 180 },
    delaySeconds: { type: Number, min: 0, max: 3600, default: 0 },
    displayDurationSeconds: { type: Number, min: 0, max: 86400, default: 0 },
    frequency: {
      type: String,
      enum: ["always", "session", "daily"],
      default: "always",
    },
    dismissible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Advertisement || mongoose.model("Advertisement", advertisementSchema);
