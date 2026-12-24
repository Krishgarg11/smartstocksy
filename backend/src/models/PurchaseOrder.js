import mongoose from 'mongoose';

const purchaseOrderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    orderedQuantity: { type: Number, required: true, min: 1 },
    receivedQuantity: { type: Number, required: true, min: 0, default: 0 },
    unitCost: { type: Number, required: true, min: 0 }
  },
  { _id: true }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    orderNumber: { type: String, required: true, trim: true },
    items: { type: [purchaseOrderItemSchema], required: true, validate: [(items) => items.length > 0, 'At least one item is required'] },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'], default: 'DRAFT', index: true },
    expectedDeliveryDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 1000, default: '' }
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ user: 1, orderNumber: 1 }, { unique: true });
purchaseOrderSchema.index({ user: 1, status: 1, createdAt: -1 });

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
