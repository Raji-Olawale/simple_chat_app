const mongoose = require('mongoose');

const messageReceiptSchema = new mongoose.Schema(
  {
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      required: true,
      index: true,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      default: 'sent',
    },
    statusUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

messageReceiptSchema.index({ message: 1, user: 1 }, { unique: true });
messageReceiptSchema.index({ conversation: 1, user: 1, status: 1 });

module.exports = mongoose.model('MessageReceipt', messageReceiptSchema);
