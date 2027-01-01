const { Server } = require('socket.io');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const MessageReceipt = require('../models/MessageReceipt');
const { verifyAccessToken } = require('../utils/auth');
const { isParticipant } = require('../utils/conversation');

function emitError(socket, event, message) {
  socket.emit(event, { success: false, message });
}

function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN || '*', methods: ['GET', 'POST'] },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('Authentication required'));

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user || user.accountStatus !== 'active') return next(new Error('Invalid or inactive account'));

      socket.user = user;
      return next();
    } catch (error) {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id;
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeenAt: null });
    socket.join(`user:${userId}`);
    io.emit('user_online', { userId: userId.toString() });

    socket.on('join_conversation', async (payload = {}, acknowledgement) => {
      try {
        const conversation = await Conversation.findById(payload.conversationId);
        if (!conversation || !isParticipant(conversation, userId)) {
          emitError(socket, 'conversation_error', 'Conversation access denied');
          if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Conversation access denied' });
          return;
        }

        socket.join(`conversation:${conversation._id}`);
        if (typeof acknowledgement === 'function') acknowledgement({ success: true, conversationId: conversation._id });
      } catch (error) {
        if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Unable to join conversation' });
      }
    });

    socket.on('leave_conversation', (payload = {}) => {
      if (payload.conversationId) socket.leave(`conversation:${payload.conversationId}`);
    });

    socket.on('send_message', async (payload = {}, acknowledgement) => {
      try {
        const content = typeof payload.content === 'string' ? payload.content.trim() : '';
        if (!payload.conversationId || !content) {
          if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Conversation ID and message content are required' });
          return;
        }

        const conversation = await Conversation.findById(payload.conversationId);
        if (!conversation || !isParticipant(conversation, userId)) {
          if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Conversation access denied' });
          return;
        }

        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          content,
          type: payload.type || 'text',
        });

        const recipientIds = conversation.participants.filter((id) => id.toString() !== userId.toString());
        await MessageReceipt.insertMany(
          recipientIds.map((recipientId) => ({
            message: message._id,
            conversation: conversation._id,
            user: recipientId,
            status: 'sent',
          })),
          { ordered: false }
        ).catch(() => null);

        conversation.lastMessage = message._id;
        conversation.lastActivityAt = new Date();
        await conversation.save();

        await message.populate('sender', 'name email profileImageUrl');
        io.to(`conversation:${conversation._id}`).emit('receive_message', message);
        io.to(`conversation:${conversation._id}`).emit('message_delivered', {
          messageId: message._id,
          conversationId: conversation._id,
        });

        if (typeof acknowledgement === 'function') {
          acknowledgement({ success: true, data: message });
        }
      } catch (error) {
        if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Unable to send message' });
      }
    });

    socket.on('mark_read', async (payload = {}, acknowledgement) => {
      try {
        const message = await Message.findById(payload.messageId);
        if (!message) {
          if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Message not found' });
          return;
        }

        const receipt = await MessageReceipt.findOneAndUpdate(
          { message: message._id, user: userId },
          { status: 'read', statusUpdatedAt: new Date() },
          { new: true }
        );

        if (!receipt) {
          if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Receipt not found' });
          return;
        }

        io.to(`conversation:${message.conversation}`).emit('message_read', {
          messageId: message._id,
          userId: userId.toString(),
          conversationId: message.conversation,
        });
        if (typeof acknowledgement === 'function') acknowledgement({ success: true, data: receipt });
      } catch (error) {
        if (typeof acknowledgement === 'function') acknowledgement({ success: false, message: 'Unable to mark message read' });
      }
    });

    socket.on('disconnect', async () => {
      const seenAt = new Date();
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeenAt: seenAt });
      io.emit('user_offline', { userId: userId.toString(), lastSeenAt: seenAt });
    });
  });

  return io;
}

module.exports = { initializeSocketServer, emitError };
