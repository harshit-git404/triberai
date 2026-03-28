import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { apiService } from '../../services/api';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { LocationPicker } from '../../components/LocationPicker';
import { Place } from '../../services/mapsService';

export const CreateEventScreen: React.FC = ({ navigation }: any) => {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [category, setCategory] = useState('');
  const [coverImageUri, setCoverImageUri] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const createMutation = useMutation({
    mutationFn: (eventData: any) => apiService.createEvent(eventData),
    onSuccess: async (createdEvent: any) => {
      if (coverImageUri && createdEvent?.id) {
        setIsUploadingImage(true);
        try {
          await apiService.uploadEventImage(createdEvent.id, coverImageUri);
        } catch (err: any) {
          Alert.alert('Image upload failed', 'Event was created but the cover image could not be uploaded.');
        } finally {
          setIsUploadingImage(false);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['events'] });
      Alert.alert('Success', 'Event created successfully!');
      navigation.goBack();
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to create event');
    },
  });

  const handleLocationSelect = (place: Place) => {
    setSelectedPlace(place);
    setLocation(place.name || place.formattedAddress);
    setShowLocationPicker(false);
  };

  const handlePickCoverImage = () => {
    launchImageLibrary(
      { mediaType: 'photo' as MediaType, quality: 0.8, maxWidth: 1200, maxHeight: 630 },
      (response: ImagePickerResponse) => {
        if (response.didCancel || response.errorCode || !response.assets?.length) return;
        const asset = response.assets[0];
        if (asset.uri) setCoverImageUri(asset.uri);
      },
    );
  };

  const handleCreate = () => {
    if (!title.trim() || (!location.trim() && !selectedPlace) || !date || !time) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    const parsedDuration = durationMinutes ? parseInt(durationMinutes, 10) : undefined;

    const eventData: any = {
      title,
      description,
      locationName: location,
      startTime: `${date}T${time}:00`,
      durationMinutes: parsedDuration && !isNaN(parsedDuration) ? parsedDuration : undefined,
      category: category || 'General',
    };

    if (selectedPlace) {
      eventData.placeId = selectedPlace.placeId;
      eventData.latitude = selectedPlace.location.lat;
      eventData.longitude = selectedPlace.location.lng;
      eventData.formattedAddress = selectedPlace.formattedAddress;
    }

    createMutation.mutate(eventData);
  };

  const isLoading = createMutation.isPending || isUploadingImage;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Event</Text>
      </View>

      <View style={styles.form}>
        <Input
          label="Event Topic *"
          placeholder="e.g. Sunday Brunch"
          value={title}
          onChangeText={setTitle}
        />

        <Input
          label="Description"
          placeholder="What's the plan?"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        {/* Cover Image Picker */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Cover Photo</Text>
          <TouchableOpacity onPress={handlePickCoverImage} style={styles.imagePicker}>
            {coverImageUri ? (
              <Image source={{ uri: coverImageUri }} style={styles.previewImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imagePlaceholderIcon}>📷</Text>
                <Text style={styles.imagePlaceholderText}>Tap to add a cover photo</Text>
              </View>
            )}
          </TouchableOpacity>
          {coverImageUri && (
            <TouchableOpacity onPress={() => setCoverImageUri(null)} style={styles.removeImageBtn}>
              <Text style={styles.removeImageText}>✕ Remove photo</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.row}>
          <View style={styles.halfWidth}>
            <Input
              label="Date *"
              placeholder="YYYY-MM-DD"
              value={date}
              onChangeText={setDate}
            />
          </View>
          <View style={styles.halfWidth}>
            <Input
              label="Time *"
              placeholder="HH:MM"
              value={time}
              onChangeText={setTime}
            />
          </View>
        </View>

        <Input
          label="Duration (minutes)"
          placeholder="e.g. 120"
          value={durationMinutes}
          onChangeText={setDurationMinutes}
          keyboardType="numeric"
        />

        <TouchableOpacity
          onPress={() => setShowLocationPicker(true)}
          style={styles.locationInput}
        >
          <Text style={styles.locationLabel}>Location *</Text>
          <View style={styles.locationValue}>
            <Text style={[styles.locationText, !location && styles.placeholder]}>
              {location || 'Select on Map'}
            </Text>
            <Text style={styles.locationArrow}>→</Text>
          </View>
        </TouchableOpacity>

        <Input
          label="Category"
          placeholder="e.g. Sports, Tech, Social"
          value={category}
          onChangeText={setCategory}
        />

        <Button
          title={isUploadingImage ? 'Uploading cover photo…' : 'Publish Event'}
          onPress={handleCreate}
          loading={isLoading}
          fullWidth
        />
      </View>

      <LocationPicker
        visible={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onSelect={handleLocationSelect}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    fontSize: 16,
    color: '#6b7280',
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  form: {
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  imagePicker: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    height: 140,
    backgroundColor: '#f9fafb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  imagePlaceholderText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  previewImage: {
    width: '100%',
    height: 160,
  },
  removeImageBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  removeImageText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '500',
  },
  locationInput: {
    marginBottom: 16,
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  locationValue: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  locationText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  placeholder: {
    color: '#9ca3af',
  },
  locationArrow: {
    fontSize: 18,
    color: '#6b7280',
    marginLeft: 8,
  },
});




