import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import chatService from '../services/chatService';
import { format, formatDistanceToNow } from 'date-fns';

const Chat = () => {
  const { user } = useAuth();
  const { socket, isUserOnline } = useSocket();
  const [loading, setLoading] = useState(true);
  const [chats, setChats] = useState([]);

  useEffect(() => {
    fetchChats();

    // Listen for new messages to update preview
    if (socket) {
      socket.on('newMessage', (data) => {
        setChats(prevChats => {
          return prevChats.map(chat => {
            if (chat.match?._id === data.matchId) {
              return {
                ...chat,
                lastMessage: {
                  content: data.message.content,
                  sender: data.message.sender._id,
                  sentAt: data.message.createdAt,
                  isRead: false
                },
                unreadCount: chat.match?._id !== data.matchId ? chat.unreadCount : chat.unreadCount + 1
              };
            }
            return chat;
          }).sort((a, b) => 
            new Date(b.lastMessage?.sentAt || 0) - new Date(a.lastMessage?.sentAt || 0)
          );
        });
      });
    }

    return () => {
      if (socket) {
        socket.off('newMessage');
      }
    };
  }, [socket]);

  const fetchChats = async () => {
    try {
      const response = await chatService.getUserChats();
      setChats(response.chats || []);
    } catch (error) {
      console.error('Failed to fetch chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOtherParticipant = (chat) => {
    return chat.participants?.find(p => p._id !== user?._id);
  };

  const truncateMessage = (content, maxLength = 50) => {
    if (!content) return '';
    return content.length > maxLength ? content.substring(0, maxLength) + '...' : content;
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Messages
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Chat with your travel companions
          </p>
        </div>

        {/* Chat List */}
        {chats.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Conversations Yet
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              When you match with someone and they accept, you can start chatting here.
            </p>
            <Link to="/find-matches" className="btn btn-primary">
              Find Travel Companions
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {chats.map((chat) => {
              const otherUser = getOtherParticipant(chat);
              const isOnline = isUserOnline(otherUser?._id) || otherUser?.isOnline;
              
              return (
                <Link
                  key={chat._id}
                  to={`/chat/${chat.match?._id}`}
                  className="block card hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-center">
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xl font-medium">
                        {otherUser?.name?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white dark:border-gray-800 ${
                          isOnline ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                      ></span>
                    </div>

                    {/* Content */}
                    <div className="ml-4 flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                          {otherUser?.name}
                        </h3>
                        {chat.lastMessage?.sentAt && (
                          <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 flex-shrink-0">
                            {formatDistanceToNow(new Date(chat.lastMessage.sentAt), { addSuffix: true })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className={`text-sm truncate ${
                          chat.unreadCount > 0 
                            ? 'text-gray-900 dark:text-white font-medium' 
                            : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {chat.lastMessage?.sender === user?._id && (
                            <span className="text-gray-400">You: </span>
                          )}
                          {truncateMessage(chat.lastMessage?.content) || 'Start a conversation'}
                        </p>
                        {chat.unreadCount > 0 && (
                          <span className="bg-primary-500 text-white text-xs font-medium px-2 py-0.5 rounded-full ml-2 flex-shrink-0">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Arrow */}
                    <svg className="w-5 h-5 text-gray-400 ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>

                  {/* Compatibility Badge */}
                  {chat.match?.compatibilityScore && (
                    <div className="mt-3 pt-3 border-t dark:border-gray-700">
                      <span className="text-xs text-primary-600 dark:text-primary-400">
                        {chat.match.compatibilityScore}% compatibility match
                      </span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default Chat;
