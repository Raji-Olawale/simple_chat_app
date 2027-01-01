const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['private', 'group'],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Group name cannot exceed 100 characters'],
      default: '',
    },
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }],
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    administrators: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastActivityAt: -1 });
conversationSchema.index({ name: 'text' });

conversationSchema.pre('validate', function () {
  if (this.type === 'group' && !this.name) {
    this.invalidate('name', 'Group name is required');
  }
  if (this.type === 'private' && this.participants.length !== 2) {
    this.invalidate('participants', 'Private conversations require exactly two participants');
  }
  if (this.type === 'group' && this.participants.length < 1) {
    this.invalidate('participants', 'Group conversations require at least one participant');
  }
});

module.exports = mongoose.model('Conversation', conversationSchema);
