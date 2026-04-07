import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import LoadingSpinner from '../components/LoadingSpinner';
import chatService from '../services/chatService';
import matchService from '../services/matchService';
import toast from 'react-hot-toast';
import { format, isToday, isYesterday } from 'date-fns';

const ChatRoom = () => {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinMatch, leaveMatch, sendMessage: socketSendMessage, sendTyping, markAsRead: socketMarkAsRead, isUserOnline } = useSocket();

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchChatData();
    joinMatch(matchId);

    return () => {
      leaveMatch(matchId);
    };
  }, [matchId]);

  useEffect(() => {
    if (socket) {
      // Listen for new messages
      socket.on('newMessage', (data) => {
        if (data.matchId === matchId) {
          setMessages(prev => [...prev, data.message]);
          scrollToBottom();
          
          // Mark as read if message is from other user
          if (data.message.sender._id !== user?._id) {
            socketMarkAsRead(matchId);
          }
        }
      });

      // Listen for typing indicators
      socket.on('userTyping', (data) => {
        if (data.matchId === matchId && data.userId !== user?._id) {
          setTypingUser(data.isTyping ? data.userName : null);
        }
      });

      // Listen for read receipts
      socket.on('messagesRead', (data) => {
        if (data.matchId === matchId) {
          setMessages(prev => prev.map(msg => 
            msg.sender._id === user?._id ? { ...msg, isRead: true } : msg
          ));
        }
      });

      // Listen for online/offline status
      socket.on('userOnline', (data) => {
        if (otherUser && data.userId === otherUser._id) {
          setOtherUser(prev => ({ ...prev, isOnline: true }));
        }
      });

      socket.on('userOffline', (data) => {
        if (otherUser && data.userId === otherUser._id) {
          setOtherUser(prev => ({ ...prev, isOnline: false, lastSeen: data.lastSeen }));
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('newMessage');
        socket.off('userTyping');
        socket.off('messagesRead');
        socket.off('userOnline');
        socket.off('userOffline');
      }
    };
  }, [socket, matchId, user, otherUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchChatData = async () => {
    try {
      const [matchRes, chatRes] = await Promise.all([
        matchService.getById(matchId),
        chatService.getMessages(matchId)
      ]);

      setMatch(matchRes.match);
      setMessages(chatRes.messages || []);
      
      const other = matchRes.match?.users?.find(u => u._id !== user?._id);
      setOtherUser(other);

      // Mark messages as read
      socketMarkAsRead(matchId);
    } catch (error) {
      toast.error('Failed to load chat');
      navigate('/chat');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    // Send typing indicator
    if (!isTyping) {
      setIsTyping(true);
      sendTyping(matchId, true);
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTyping(matchId, false);
    }, 2000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;

    const messageContent = newMessage.trim();
    setNewMessage('');
    setSending(true);

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setIsTyping(false);
    sendTyping(matchId, false);

    try {
      // Send via socket for real-time delivery
      socketSendMessage(matchId, messageContent);
      
      // Also send via API for persistence
      await chatService.sendMessage(matchId, messageContent);
    } catch (error) {
      toast.error('Failed to send message');
      setNewMessage(messageContent);
    } finally {
      setSending(false);
    }
  };

  const formatMessageDate = (date) => {
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMMM d, yyyy');
  };

  const formatMessageTime = (date) => {
    return format(new Date(date), 'h:mm a');
  };

  const groupMessagesByDate = (messages) => {
    const groups = {};
    messages.forEach(msg => {
      const date = formatMessageDate(msg.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(msg);
    });
    return groups;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const messageGroups = groupMessagesByDate(messages);
  const isOnline = isUserOnline(otherUser?._id) || otherUser?.isOnline;

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm px-4 py-3 flex items-center">
        <Link to="/chat" className="mr-4 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        
        <div className="flex items-center flex-1">
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-medium">
              {otherUser?.name?.charAt(0).toUpperCase() || '?'}
            </div>
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 ${
                isOnline ? 'bg-green-500' : 'bg-gray-300'
              }`}
            ></span>
          </div>
          <div className="ml-3">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {otherUser?.name}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {typingUser ? (
                <span className="text-primary-500">Typing...</span>
              ) : isOnline ? (
                'Online'
              ) : (
                `Last seen ${otherUser?.lastSeen ? format(new Date(otherUser.lastSeen), 'MMM d, h:mm a') : 'recently'}`
              )}
            </p>
          </div>
        </div>

        {/* Compatibility score */}
        <div className="text-right">
          <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
            {match?.compatibilityScore}%
          </span>
          <p className="text-xs text-gray-500">match</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 chat-scrollbar">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-3xl font-medium mb-4">
              {otherUser?.name?.charAt(0).toUpperCase() || '?'}
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {otherUser?.name}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              You matched with {match?.compatibilityScore}% compatibility
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
              Say hello and start planning your trip together!
            </p>
          </div>
        ) : (
          Object.entries(messageGroups).map(([date, msgs]) => (
            <div key={date}>
              {/* Date divider */}
              <div className="flex items-center justify-center my-4">
                <span className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded-full text-xs text-gray-600 dark:text-gray-400">
                  {date}
                </span>
              </div>

              {/* Messages for this date */}
              {msgs.map((msg, index) => {
                const isOwn = msg.sender._id === user?._id || msg.sender === user?._id;
                const showAvatar = !isOwn && (index === 0 || msgs[index - 1]?.sender._id !== msg.sender._id);

                return (
                  <div
                    key={msg._id || index}
                    className={`flex mb-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isOwn && showAvatar && (
                      <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xs font-medium mr-2 flex-shrink-0">
                        {otherUser?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    {!isOwn && !showAvatar && <div className="w-10" />}
                    
                    <div className={`max-w-xs md:max-w-md lg:max-w-lg`}>
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          isOwn
                            ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-br-md'
                            : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-md shadow-sm'
                        }`}
                      >
                        <p className="break-words">{msg.content}</p>
                      </div>
                      <div className={`flex items-center mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                        <span className="text-xs text-gray-400">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                        {isOwn && (
                          <span className="ml-1 text-xs text-gray-400">
                            {msg.isRead ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
        
        {/* Typing indicator */}
        {typingUser && (
          <div className="flex items-center mb-2">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xs font-medium mr-2">
              {otherUser?.name?.charAt(0).toUpperCase() || '?'}
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl rounded-bl-md px-4 py-2 shadow-sm">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white dark:bg-gray-800 border-t dark:border-gray-700 px-4 py-3">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <input
            type="text"
            value={newMessage}
            onChange={handleTyping}
            placeholder="Type a message..."
            className="flex-1 input rounded-full"
            autoFocus
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-full flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {sending ? (
              <LoadingSpinner size="sm" />
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatRoom;
