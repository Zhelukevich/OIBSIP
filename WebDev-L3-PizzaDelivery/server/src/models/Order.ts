import { Schema, model } from "mongoose";

export const orderStatuses = [
  "AWAITING_PAYMENT",
  "PAYMENT_FAILED",
  "RECEIVED",
  "IN_KITCHEN",
  "SENT_TO_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ingredients: [
      {
        inventoryItem: { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ["USD", "INR", "PLN"] },
    status: { type: String, enum: orderStatuses, default: "AWAITING_PAYMENT", index: true },
    statusHistory: [
      {
        status: { type: String, enum: orderStatuses, required: true },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    reservationRecovery: {
      attempts: { type: Number, default: 0 },
      nextAttemptAt: Date,
      lastFailureAt: Date,
    },
    payuCheckout: {
      orderId: String,
      externalOrderId: String,
      redirectUrl: { type: String, select: false },
    },
  },
  { timestamps: true },
);

orderSchema.index({ status: 1, createdAt: 1 });
orderSchema.index({ razorpayOrderId: 1 }, { sparse: true });

export const Order = model("Order", orderSchema);
