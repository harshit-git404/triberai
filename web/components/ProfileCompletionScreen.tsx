import React, { useState, useRef, useEffect } from 'react';
import type { AuthUser } from '../services/authService';
import { webAuthService } from '../services/authService';
import { apiClient } from '../services/apiClient';

interface ProfileCompletionScreenProps {
  user: AuthUser;
  onComplete: (updatedUser: AuthUser) => void;
  onSkip: () => void;
}

export const ProfileCompletionScreen: React.FC<ProfileCompletionScreenProps> = ({
  user,
  onComplete,
  onSkip,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(true);
  const [editBio, setEditBio] = useState(user.bio ?? '');
  const [editProfession, setEditProfession] = useState(user.profession ?? '');
  const [photos, setPhotos] = useState<string[]>(user.photos ?? []);
  const [interests, setInterests] = useState<Record<string, number>>(user.interests ?? {});
  const [newInterest, setNewInterest] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const removeInterest = (key: string) => {
    const newInterests = { ...interests };
    delete newInterests[key];
    setInterests(newInterests);
  };

  const addInterest = () => {
    if (newInterest.trim()) {
      setInterests({ ...interests, [newInterest.trim()]: 5 });
      setNewInterest('');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const updated: any = await apiClient.upload(`/users/${user.id}/avatar`, formData);
      if (updated?.avatar) {
        const existingPhotos = photos.length > 0 ? photos : [];
        const newPhotos = existingPhotos.includes(updated.avatar)
          ? existingPhotos
          : [...existingPhotos, updated.avatar];
        setPhotos(newPhotos);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to upload photo');
    }
    e.target.value = '';
  };

  const handleComplete = async () => {
    setIsSaving(true);
    try {
      const updatedUser: AuthUser = {
        ...user,
        bio: editBio,
        profession: editProfession,
        photos,
        avatar: photos.length > 0 ? photos[0] : user.avatar,
        interests: interests as Record<string, number>,
      };
      webAuthService.updateStoredUser(updatedUser);
      const freshUser = webAuthService.getUser();
      if (freshUser) {
        onComplete(freshUser);
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Complete Your Profile</h2>
            <p className="text-sm text-gray-500">Add photos, bio, and interests</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Photos Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                Photos
              </h3>
              <span className="text-xs text-gray-500">{photos.length}/6</span>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
            <div className="grid grid-cols-3 gap-2 mb-3">
              {photos.map((url, i) => (
                <div
                  key={i}
                  className={`relative rounded-xl overflow-hidden bg-gray-100 aspect-square ${
                    i === 0 ? 'col-span-2 row-span-2' : ''
                  }`}
                >
                  <img src={url} className="w-full h-full object-cover" alt={`photo-${i}`} />
                  <button
                    onClick={() => removePhoto(i)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shadow-md hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
              {photos.length < 6 && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="col-span-1 rounded-xl border-2 border-dashed border-gray-300 hover:border-blue-400 flex items-center justify-center bg-gray-50 hover:bg-blue-50 transition cursor-pointer"
                >
                  <span className="text-2xl">+</span>
                </button>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Upload up to 6 photos. The first photo will be your avatar.
            </p>
          </div>

          {/* Bio Section */}
          <div>
            <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">
              Bio
            </label>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="w-full border border-gray-200 rounded-lg p-3 text-sm h-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Tell us about yourself..."
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">{editBio.length}/500</p>
          </div>

          {/* Profession Section */}
          <div>
            <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">
              Profession
            </label>
            <input
              type="text"
              value={editProfession}
              onChange={(e) => setEditProfession(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Software Engineer, Designer, etc."
              maxLength={100}
            />
          </div>

          {/* Interests Section */}
          <div>
            <label className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
              Interests
            </label>
            <div className="space-y-2 mb-3">
              {Object.entries(interests).map(([interest, rating]) => (
                <div
                  key={interest}
                  className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
                >
                  <span className="text-sm font-medium text-gray-900">{interest}</span>
                  <div className="flex items-center space-x-2">
                    <div className="flex text-yellow-400 text-sm">
                      {'★'.repeat(rating as number)}
                      {'☆'.repeat(5 - (rating as number))}
                    </div>
                    <button
                      onClick={() => removeInterest(interest)}
                      className="text-gray-400 hover:text-red-500 text-xs ml-2 font-medium"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInterest();
                  }
                }}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add interest (e.g., Tech, Art, Sports)..."
                maxLength={50}
              />
              <button
                onClick={addInterest}
                disabled={!newInterest.trim()}
                className="bg-black text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Add interests to help connect with like-minded people
            </p>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex space-x-3">
          <button
            onClick={onSkip}
            className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Skip for Now
          </button>
          <button
            onClick={handleComplete}
            disabled={isSaving}
            className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : 'Complete Profile'}
          </button>
        </div>
      </div>
    </div>
  );
};
