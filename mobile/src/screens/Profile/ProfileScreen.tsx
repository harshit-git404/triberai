import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { useAuth } from '../../hooks/useAuth';
import { apiService } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const ProfileScreen: React.FC = ({ navigation }: any) => {
  const { user, logout, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editProfession, setEditProfession] = useState(user?.profession || '');
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiService.updateProfile(user?.id, data),
    onSuccess: (updatedData: any) => {
      setIsEditing(false);
      if (updatedData) {
        updateUser({ name: updatedData.name, bio: updatedData.bio, profession: updatedData.profession });
      }
      Alert.alert('Success', 'Profile updated successfully');
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      name: editName,
      bio: editBio,
      profession: editProfession,
    });
  };

  const handleAvatarPress = () => {
    if (!isEditing) {
      setIsEditing(true);
      return;
    }
    launchImageLibrary(
      { mediaType: 'photo' as MediaType, quality: 0.8, maxWidth: 800, maxHeight: 800 },
      async (response: ImagePickerResponse) => {
        if (response.didCancel || response.errorCode || !response.assets?.length) return;
        const asset = response.assets[0];
        if (!asset.uri) return;

        setLocalAvatar(asset.uri);
        setIsUploadingAvatar(true);
        try {
          const updatedUser = await apiService.uploadAvatar(user!.id, asset.uri);
          // Persist new avatar into AsyncStorage and update global auth state
          await updateUser({ avatar: updatedUser?.avatar || asset.uri });
          Alert.alert('Success', 'Avatar updated!');
        } catch (err: any) {
          Alert.alert('Upload failed', err.message || 'Could not upload image');
          setLocalAvatar(null);
        } finally {
          setIsUploadingAvatar(false);
        }
      },
    );
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const avatarUri = localAvatar || user?.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user?.name || 'U');

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.profileHeader}>
          <TouchableOpacity onPress={handleAvatarPress} style={styles.avatarContainer}>
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
            {isUploadingAvatar && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color="#fff" />
              </View>
            )}
            {isEditing && !isUploadingAvatar && (
              <View style={styles.avatarEditBadge}>
                <Text style={styles.avatarEditIcon}>📷</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.profileInfo}>
            {isEditing ? (
              <Input
                value={editName}
                onChangeText={setEditName}
                containerStyle={styles.editInput}
              />
            ) : (
              <Text style={styles.name}>
                {user?.name}, {user?.age}
              </Text>
            )}
            {isEditing ? (
              <Input
                value={editProfession}
                onChangeText={setEditProfession}
                containerStyle={styles.editInput}
              />
            ) : (
              <Text style={styles.profession}>{user?.profession}</Text>
            )}
            <TouchableOpacity
              onPress={() => navigation.navigate('UserProfile', { userId: user?.id })}
            >
              <Text style={styles.connections}>
                {user?.connectionsCount || 0} Connections
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => (isEditing ? handleSave() : setIsEditing(true))}
        >
          <Text style={styles.editButton}>{isEditing ? 'Save' : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        {isEditing ? (
          <Input
            value={editBio}
            onChangeText={setEditBio}
            multiline
            numberOfLines={4}
            containerStyle={styles.editInput}
          />
        ) : (
          <Text style={styles.bio}>{user?.bio || 'No bio available'}</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Interests</Text>
        <View style={styles.interestsContainer}>
          {Object.entries(user?.interests || {}).map(([interest, rating]) => (
            <View key={interest} style={styles.interestItem}>
              <Text style={styles.interestName}>{interest}</Text>
              <Text style={styles.interestRating}>
                {'★'.repeat(rating as number)}{'☆'.repeat(5 - (rating as number))}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title="Logout"
          onPress={handleLogout}
          variant="outline"
          fullWidth
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  profileHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginRight: 16,
    position: 'relative',
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#e5e7eb',
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 48,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarEditIcon: {
    fontSize: 13,
  },
  profileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  profession: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  connections: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  editButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
    textAlign: 'right',
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  bio: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  editInput: {
    marginBottom: 0,
  },
  interestsContainer: {
    gap: 8,
  },
  interestItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  interestName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  interestRating: {
    fontSize: 12,
    color: '#fbbf24',
  },
  footer: {
    padding: 16,
    marginTop: 16,
  },
});







