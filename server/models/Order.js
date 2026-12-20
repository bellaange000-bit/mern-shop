const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{ product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, name: String, price: Number, quantity: Number }],
  total: Number,
  status: { type: String, default: 'confirmée' },
  paymentMethod: { type: String, default: 'simulé' }
}, { timestamps: true });
module.exports = mongoose.model('Order', orderSchema);
