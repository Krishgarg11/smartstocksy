import Supplier from '../models/Supplier.js';

function notFound() {
  const error = new Error('Supplier not found');
  error.statusCode = 404;
  return error;
}

async function linkedOrderCount(supplierId, userId) {
  const PurchaseOrder = Supplier.db.models.PurchaseOrder;
  return PurchaseOrder ? PurchaseOrder.countDocuments({ supplier: supplierId, user: userId }) : 0;
}

export async function listSuppliers(req, res, next) {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const filter = { user: req.userId };
    if (req.query.q) filter.$or = [{ name: { $regex: req.query.q, $options: 'i' } }, { company: { $regex: req.query.q, $options: 'i' } }, { email: { $regex: req.query.q, $options: 'i' } }, { phone: { $regex: req.query.q, $options: 'i' } }];
    const [suppliers, total] = await Promise.all([Supplier.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(), Supplier.countDocuments(filter)]);
    res.json({ success: true, suppliers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

export async function createSupplier(req, res, next) {
  try {
    const supplier = await Supplier.create({ ...req.body, user: req.userId });
    res.status(201).json({ success: true, supplier });
  } catch (error) { next(error); }
}

export async function getSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, user: req.userId }).lean();
    if (!supplier) throw notFound();
    res.json({ success: true, supplier });
  } catch (error) { next(error); }
}

export async function updateSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findOneAndUpdate({ _id: req.params.id, user: req.userId }, req.body, { new: true, runValidators: true }).lean();
    if (!supplier) throw notFound();
    res.json({ success: true, supplier });
  } catch (error) { next(error); }
}

export async function deleteSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, user: req.userId });
    if (!supplier) throw notFound();
    const orders = await linkedOrderCount(supplier._id, req.userId);
    if (orders > 0) return res.status(409).json({ success: false, message: 'Cannot delete a supplier linked to purchase orders', orderCount: orders });
    await supplier.deleteOne();
    res.json({ success: true, message: 'Supplier deleted' });
  } catch (error) { next(error); }
}
