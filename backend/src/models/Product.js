import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 2, maxlength: 160 },
    SKU: { type: String, required: [true, 'SKU is required'], trim: true, uppercase: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    purchasePrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minStockLevel: { type: Number, required: true, min: 0, default: 0 },
    supplier: { type: String, trim: true, maxlength: 160, default: '' }
  },
  { timestamps: true }
);

productSchema.index({ user: 1, SKU: 1 }, { unique: true });
productSchema.index({ user: 1, category: 1 });

export default mongoose.model('Product', productSchema);
