import mongoose from 'mongoose';

const inventoryMovementSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    sku: { type: String, required: true },
    delta: { type: Number, required: true }, // positive for add, negative for deduct
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: {
      type: String,
      enum: ['order_placed', 'order_cancelled', 'return_restock', 'admin_adjustment', 'initial_stock'],
      required: true,
    },
    note: { type: String, default: '', maxlength: 300 },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ createdAt: -1 });

export const InventoryMovement = mongoose.model('InventoryMovement', inventoryMovementSchema);
