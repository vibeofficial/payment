const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'successful', 'failed'],
    default: 'pending'
  },
  reference: {
    type: String,
    required: true
  },
}, { timestamps: true });

const paymentModel = mongoose.model('payments', paymentSchema);

module.exports = paymentModel;