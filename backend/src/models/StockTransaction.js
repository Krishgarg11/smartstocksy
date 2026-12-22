import mongoose from 'mongoose';

const stockTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, enum: ['IN', 'OUT'], required: [true, 'Transaction type is required'] },
    quantity: { type: Number, required: [true, 'Quantity is required'], min: [1, 'Quantity must be positive'] },
    previousStock: { type: Number, required: [true, 'Previous stock is required'], min: [0, 'Previous stock cannot be negative'] },
    updatedStock: { type: Number, required: [true, 'Updated stock is required'], min: [0, 'Updated stock cannot be negative'] },
    notes: { type: String, trim: true, maxlength: [500, 'Notes must be at most 500 characters'], default: '' }
  },
  { timestamps: true }
);

stockTransactionSchema.index({ user: 1, createdAt: -1 });
stockTransactionSchema.index({ product: 1, createdAt: -1 });

export default mongoose.model('StockTransaction', stockTransactionSchema);
