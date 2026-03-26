import React, { useState, useRef } from 'react';
import type { AuthUser } from '../services/authService';
import { webAuthService } from '../services/authService';
import { apiClient } from '../services/apiClient';

interface ProfileCompletionScreenProps {
  user: AuthUser;
  onComplete: (updatedUser: AuthUser) => void;
}

export const ProfileCompletionScreen: React.FC<ProfileCompletionScreenProps> = ({
  user,
  onComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [photos, setPhotos] = useState<string[]>(user.photos ?? []);
  const [editBio, setEditBio] = useState(user.bio ?? '');
  const [editProfession, setEditProfession] = useState(user.profession ?? '');
  const [interests, setInterests] = useState<Record<string, number>>(user.interests ?? {});
  const [newInterest, setNewInterest] = useState('');

  // Photo handlers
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

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  // Interest handlers
  const addInterest = () => {
    if (newInterest.trim()) {
      setInterests({ ...interests, [newInterest.trim()]: 5 });
      setNewInterest('');
    }
  };

  const removeInterest = (key: string) => {
    const newInterests = { ...interests };
    delete newInterests[key];
    setInterests(newInterests);
  };

  // Step handlers
  const handleNextStep = () => {
    if (currentStep === 1 && photos.length === 0) {
      alert('Please add at least one photo');
      return;
    }
    if (currentStep < 3) {
      setCurrentStep((currentStep + 1) as 1 | 2 | 3);
    }
  };

  const handleSkip = () => {
    if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as 1 | 2 | 3);
    }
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
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col">
        {/* Header with Progress */}
        <div className="sticky top-0 bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Complete Your Profile</h2>
              <p className="text-sm text-gray-500">Step {currentStep} of 3</p>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Step 1: Photos */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Add Your Photos</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Add at least one photo to continue. Your first photo will be your profile picture.
                </p>

                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />

                <div className="grid grid-cols-3 gap-2 mb-4">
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
                      <span className="text-2xl text-gray-400">+</span>
                    </button>
                  )}
                </div>

                <p className="text-xs text-gray-500">
                  {photos.length}/6 photos uploaded • {photos.length === 0 && 'Add at least 1 photo to continue'}
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Bio */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Tell Us About Yourself</h3>

                <div className="mb-6">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Bio</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg p-3 text-sm h-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Tell us about yourself..."
                    maxLength={500}
                  />
                  <p className="text-xs text-gray-500 mt-1">{editBio.length}/500</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Profession</label>
                  <input
                    type="text"
                    value={editProfession}
                    onChange={(e) => setEditProfession(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Software Engineer, Designer, etc."
                    maxLength={100}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Interests */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">What Are Your Interests?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Add interests to help connect with like-minded people.
                </p>

                <div className="space-y-2 mb-4">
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
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex gap-3">
          {currentStep > 1 && (
            <button
              onClick={handleBack}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
          )}

          {currentStep < 3 && (
            <>
              <button
                onClick={handleNextStep}
                disabled={currentStep === 1 && photos.length === 0}
                className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </>
          )}

          {currentStep === 2 && (
            <button
              onClick={() => setCurrentStep(3)}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Skip
            </button>
          )}

          {currentStep === 3 && (
            <>
              <button
                onClick={handleSkip}
                className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Skip
              </button>
              <button
                onClick={handleComplete}
                disabled={isSaving}
                className="flex-1 bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : 'Complete'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
