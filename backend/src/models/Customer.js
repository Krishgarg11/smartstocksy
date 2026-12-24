import mongoose from 'mongoose';
const customerSchema = new mongoose.Schema({ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 }, email: { type: String, trim: true, lowercase: true, default: '' }, phone: { type: String, trim: true, maxlength: 40, default: '' }, address: { type: String, trim: true, maxlength: 500, default: '' }, company: { type: String, trim: true, maxlength: 160, default: '' }, notes: { type: String, trim: true, maxlength: 1000, default: '' } }, { timestamps: true });
customerSchema.index({ user: 1, name: 1 });
export default mongoose.model('Customer', customerSchema);
