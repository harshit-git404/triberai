import React from 'react';
import { User, SubscriptionTier } from '../types';

interface LeftSidebarProps {
  currentUser: User;
  subscriptionTier: SubscriptionTier;
  connectionsCount: number;
  onViewProfile: () => void;
  onViewConnections: () => void;
  onOpenPremium: () => void;
  onTabChange: (tab: string) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  currentUser,
  subscriptionTier,
  connectionsCount,
  onViewProfile,
  onViewConnections,
  onOpenPremium,
  onTabChange,
}) => {
  const tierColor =
    subscriptionTier === 'pro'
      ? 'from-purple-500 to-indigo-600'
      : subscriptionTier === 'basic'
      ? 'from-blue-500 to-blue-600'
      : 'from-gray-400 to-gray-500';

  return (
    <aside className="w-60 xl:w-64 flex-shrink-0 hidden lg:flex flex-col gap-3 pt-4 pb-4 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto no-scrollbar">
      {/* Profile Card */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
        {/* Banner */}
        <div className="h-14 bg-gradient-to-r from-blue-500 to-indigo-600 relative">
          <button
            onClick={onViewProfile}
            className="absolute -bottom-8 left-4 block"
          >
            <img
              src={currentUser.avatar}
              className="w-16 h-16 rounded-full border-3 border-white object-cover shadow-md hover:opacity-90 transition-opacity"
              style={{ borderWidth: 3 }}
              alt={currentUser.name}
            />
          </button>
        </div>

        <div className="pt-10 pb-3 px-4">
          <button onClick={onViewProfile} className="block text-left hover:underline">
            <h3 className="font-semibold text-gray-900 text-sm leading-tight">
              {currentUser.name}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 leading-snug line-clamp-2">
              {currentUser.profession ?? currentUser.bio ?? ''}
            </p>
          </button>

          {/* Subscription badge */}
          <div className="mt-2">
            <span
              className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r ${tierColor} text-white`}
            >
              {subscriptionTier} Plan
            </span>
          </div>

          <div className="mt-3 border-t border-gray-100 pt-2 space-y-2">
            {/* Connections */}
            <button
              onClick={onViewConnections}
              className="w-full flex justify-between items-center text-xs hover:bg-gray-50 py-1 rounded transition-colors"
            >
              <span className="text-gray-500">Connections</span>
              <span className="font-semibold text-blue-600">{connectionsCount}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm py-2">
        <nav className="space-y-0.5">
          <SidebarLink
            icon="💬"
            label="Messages"
            onClick={() => onTabChange('chat')}
          />
          <SidebarLink
            icon="📍"
            label="Visits"
            onClick={() => onTabChange('visits')}
          />
          <SidebarLink
            icon="📅"
            label="Events"
            onClick={() => onTabChange('events')}
          />
          <SidebarLink
            icon="👥"
            label="My Communities"
            onClick={() => onTabChange('chat')}
          />
        </nav>
      </div>

      {/* Premium CTA (only for free) */}
      {subscriptionTier === 'free' && (
        <div className="bg-gradient-to-br from-amber-50 to-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <svg className="w-4 h-4 text-yellow-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <p className="text-xs font-bold text-yellow-800">Try Premium</p>
          </div>
          <p className="text-[11px] text-yellow-700 mb-2">
            See more connections, unlock AI features & events.
          </p>
          <button
            onClick={onOpenPremium}
            className="w-full text-xs font-semibold py-1.5 rounded-full border border-yellow-500 text-yellow-700 hover:bg-yellow-100 transition-colors"
          >
            Get Premium free for 1 month
          </button>
        </div>
      )}

      {/* Footer links */}
      <div className="px-2">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          {['About', 'Help', 'Privacy', 'Terms'].map((item) => (
            <span key={item} className="text-[10px] text-gray-400 cursor-default hover:underline hover:text-blue-500">
              {item}
            </span>
          ))}
        </div>
        <p className="text-[10px] text-gray-300 mt-1">SocialAI © 2026</p>
      </div>
    </aside>
  );
};

const SidebarLink: React.FC<{ icon: string; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded transition-colors text-left"
  >
    <span className="text-base leading-none">{icon}</span>
    <span>{label}</span>
  </button>
);
