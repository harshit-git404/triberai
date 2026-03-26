import React, { useEffect, useState, useCallback } from 'react';
import { chatService } from '../services/chatService';

interface NotificationItem {
  id: string;
  type: 'connection_request' | 'connection_accepted';
  data: {
    connectionId?: string;
    requesterId?: string;
    requesterName?: string;
    requesterAvatar?: string;
    accepterId?: string;
    accepterName?: string;
    accepterAvatar?: string;
  };
  isRead: boolean;
  createdAt: string;
}

interface Props {
  onClose: () => void;
  onCountChange: (count: number) => void;
}

export const NotificationsPanel: React.FC<Props> = ({ onClose, onCountChange }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await chatService.getNotifications() as NotificationItem[];
      setNotifications(data);
      const unread = data.filter(n => !n.isRead).length;
      onCountChange(unread);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (notif: NotificationItem) => {
    if (!notif.data.connectionId) return;
    setActionLoading(p => ({ ...p, [notif.id]: true }));
    try {
      await chatService.acceptConnection(notif.data.connectionId);
      await chatService.markNotificationRead(notif.id);
      setNotifications(prev =>
        prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n),
      );
      onCountChange(notifications.filter(n => !n.isRead && n.id !== notif.id).length);
      alert(`Connected with ${notif.data.requesterName}!`);
    } catch (e: any) {
      alert(e.message || 'Failed to accept request');
    } finally {
      setActionLoading(p => ({ ...p, [notif.id]: false }));
    }
  };

  const handleDecline = async (notif: NotificationItem) => {
    if (!notif.data.connectionId) return;
    setActionLoading(p => ({ ...p, [notif.id]: true }));
    try {
      await chatService.declineConnection(notif.data.connectionId);
      await chatService.markNotificationRead(notif.id);
      setNotifications(prev => prev.filter(n => n.id !== notif.id));
      onCountChange(notifications.filter(n => !n.isRead && n.id !== notif.id).length);
    } catch (e: any) {
      alert(e.message || 'Failed to decline request');
    } finally {
      setActionLoading(p => ({ ...p, [notif.id]: false }));
    }
  };

  const handleMarkAllRead = async () => {
    await chatService.markAllNotificationsRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    onCountChange(0);
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="absolute inset-0 z-[110] bg-white flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <div className="flex items-center">
          <button onClick={onClose} className="text-gray-500 mr-3 text-lg">← Back</button>
          <h1 className="text-xl font-bold">Notifications</h1>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button
            onClick={handleMarkAllRead}
            className="text-blue-600 text-sm font-medium hover:underline"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center mt-20">
            <div className="text-5xl mb-4">🔔</div>
            <p className="text-gray-500 font-medium">No notifications yet</p>
            <p className="text-sm text-gray-400 mt-1">Connection requests will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {notifications.map(notif => {
              const isRequest = notif.type === 'connection_request';
              const name = isRequest ? notif.data.requesterName : notif.data.accepterName;
              const avatar = isRequest ? notif.data.requesterAvatar : notif.data.accepterAvatar;
              const busy = actionLoading[notif.id];

              return (
                <div
                  key={notif.id}
                  className={`px-4 py-4 flex items-start gap-3 ${!notif.isRead ? 'bg-blue-50' : 'bg-white'}`}
                >
                  {/* Avatar */}
                  <img
                    src={avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'U')}`}
                    className="w-12 h-12 rounded-full object-cover flex-shrink-0 border border-gray-100"
                    alt={name}
                  />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-gray-800">
                        <span className="font-semibold">{name}</span>{' '}
                        {isRequest
                          ? 'sent you a connection request'
                          : 'accepted your connection request'}
                      </p>
                      <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                        {formatTime(notif.createdAt)}
                      </span>
                    </div>

                    {/* Action buttons for pending requests */}
                    {isRequest && !notif.isRead && (
                      <div className="flex gap-2 mt-2">
                        <button
                          disabled={busy}
                          onClick={() => handleAccept(notif)}
                          className="px-4 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-full disabled:opacity-50 hover:bg-blue-700 active:scale-95 transition-all"
                        >
                          {busy ? '…' : 'Accept'}
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleDecline(notif)}
                          className="px-4 py-1.5 bg-gray-100 text-gray-700 text-sm font-semibold rounded-full disabled:opacity-50 hover:bg-gray-200 active:scale-95 transition-all"
                        >
                          {busy ? '…' : 'Decline'}
                        </button>
                      </div>
                    )}

                    {/* Accepted message */}
                    {!isRequest && (
                      <p className="text-xs text-green-600 font-medium mt-1">✓ You are now connected</p>
                    )}

                    {/* Already acted on request */}
                    {isRequest && notif.isRead && (
                      <p className="text-xs text-gray-400 mt-1">Request handled</p>
                    )}
                  </div>

                  {/* Unread dot */}
                  {!notif.isRead && (
                    <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 mt-1" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
