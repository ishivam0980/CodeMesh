import mongoose from "mongoose";

const AnnotationSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    nodeId: {
      type: String,
      required: true,
      index: true,
    },
    nodeLabel: {
      type: String,
      default: "",
    },
    authorName: {
      type: String,
      required: true,
    },
    authorId: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
      maxlength: 500,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    versionKey: false,
  }
);

// Compound index for querying a room's annotations by creation time
AnnotationSchema.index({ roomId: 1, createdAt: 1 });

export default mongoose.model("Annotation", AnnotationSchema);
