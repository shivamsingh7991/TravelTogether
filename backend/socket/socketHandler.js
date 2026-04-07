const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Match = require('../models/Match');

/**
 * Socket.IO Handler
 * Manages real-time communication for chat and notifications
 */
const socketHandler = (io) => {
  // Middleware for authentication
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);

      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      // Attach user to socket
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.user._id})`);

    // Update user's socket ID and online status
    await User.findByIdAndUpdate(socket.user._id, {
      socketId: socket.id,
      isOnline: true,
      lastSeen: new Date()
    });

    // Join user's personal room
    socket.join(`user:${socket.user._id}`);

    // Join all active match rooms
    const matches = await Match.find({
      users: socket.user._id,
      status: 'accepted'
    });

    matches.forEach(match => {
      socket.join(`match:${match._id}`);
    });

    // Broadcast online status to connected matches
    matches.forEach(match => {
      socket.to(`match:${match._id}`).emit('userOnline', {
        userId: socket.user._id,
        matchId: match._id
      });
    });

    /**
     * Handle joining a match room
     */
    socket.on('joinMatch', async (matchId) => {
      try {
        const match = await Match.findById(matchId);

        if (match && match.includesUser(socket.user._id) && match.chatEnabled) {
          socket.join(`match:${matchId}`);
          console.log(`${socket.user.name} joined match room: ${matchId}`);
        }
      } catch (error) {
        console.error('Error joining match:', error);
      }
    });

    /**
     * Handle leaving a match room
     */
    socket.on('leaveMatch', (matchId) => {
      socket.leave(`match:${matchId}`);
      console.log(`${socket.user.name} left match room: ${matchId}`);
    });

    /**
     * Handle sending a message via socket
     */
    socket.on('sendMessage', async (data) => {
      try {
        const { matchId, content, messageType = 'text' } = data;

        // Verify match and chat access
        const match = await Match.findById(matchId);

        if (!match || !match.includesUser(socket.user._id) || !match.chatEnabled) {
          socket.emit('error', { message: 'Cannot send message' });
          return;
        }

        // Get or create chat
        let chat = await Chat.findOne({ match: matchId });
        if (!chat) {
          chat = await Chat.findOrCreateForMatch(matchId, match.users);
        }

        // Add message
        const message = await chat.addMessage(socket.user._id, content, messageType);

        // Update match last activity
        match.lastActivity = new Date();
        await match.save();

        // Emit to all users in the match room
        io.to(`match:${matchId}`).emit('newMessage', {
          chatId: chat._id,
          matchId,
          message: {
            _id: message._id,
            sender: {
              _id: socket.user._id,
              name: socket.user.name,
              profilePhoto: socket.user.profilePhoto
            },
            content: message.content,
            messageType: message.messageType,
            createdAt: message.createdAt,
            isRead: false
          }
        });

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    /**
     * Handle typing indicator
     */
    socket.on('typing', (data) => {
      const { matchId, isTyping } = data;
      socket.to(`match:${matchId}`).emit('userTyping', {
        matchId,
        userId: socket.user._id,
        userName: socket.user.name,
        isTyping
      });
    });

    /**
     * Handle marking messages as read
     */
    socket.on('markAsRead', async (data) => {
      try {
        const { matchId } = data;

        const chat = await Chat.findOne({ match: matchId });
        if (chat && chat.participants.some(p => p.toString() === socket.user._id.toString())) {
          await chat.markAsRead(socket.user._id);

          // Notify other user
          socket.to(`match:${matchId}`).emit('messagesRead', {
            matchId,
            readBy: socket.user._id
          });
        }
      } catch (error) {
        console.error('Error marking as read:', error);
      }
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.name}`);

      // Update user's online status
      await User.findByIdAndUpdate(socket.user._id, {
        isOnline: false,
        lastSeen: new Date(),
        socketId: null
      });

      // Broadcast offline status to connected matches
      const matches = await Match.find({
        users: socket.user._id,
        status: 'accepted'
      });

      matches.forEach(match => {
        socket.to(`match:${match._id}`).emit('userOffline', {
          userId: socket.user._id,
          matchId: match._id,
          lastSeen: new Date()
        });
      });
    });

    /**
     * Handle errors
     */
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Log socket.io errors
  io.on('error', (error) => {
    console.error('Socket.IO error:', error);
  });
};

module.exports = socketHandler;
