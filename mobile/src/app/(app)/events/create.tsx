import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  createEvent,
  type CreateEventInput,
} from '../../../features/events/api/events.api';
import { buttonStyles } from '../../../utils/buttonStyles';

export default function CreateEventScreen() {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const { control, handleSubmit } = useForm<CreateEventInput>({
    defaultValues: {
      title: '',
      description: '',
      date: null,
      time: null,
      location: '',
    },
  });

  const onSubmit = async (data: CreateEventInput) => {
    try {
      console.log('FORM DATA', data);
      const response = await createEvent(data);
      console.log('Create event response', response);
      router.back();
    } catch (error) {
      console.log('Create event error', error);
    }
  };

  function formatDate(date: Date | null) {
    if (!date) {
      return 'Select date';
    }

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  function formatTime(date: Date | null) {
    if (!date) {
      return 'Select time';
    }

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => {
              router.back();
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back-outline" size={22} color="#111" />
          </Pressable>
          <Text style={styles.headerTitle}>Create Event</Text>
        </View>

        <Controller
          control={control}
          name="title"
          rules={{ required: 'Title is required' }}
          render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                onBlur={onBlur}
                onChangeText={onChange}
                placeholder="Title"
                style={styles.input}
                value={value}
              />
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { onBlur, onChange, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                multiline
                onBlur={onBlur}
                onChangeText={onChange}
                placeholder="Description"
                style={[styles.input, styles.multilineInput]}
                value={value}
              />
            </View>
          )}
        />

        <View style={styles.dateTimeRow}>
          <Controller
            control={control}
            name="date"
            rules={{ required: 'Date is required' }}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <View style={[styles.fieldGroup, styles.dateTimeField]}>
                <Text style={styles.label}>Date</Text>
                <Pressable
                  onPress={() => {
                    setShowDatePicker(true);
                  }}
                  style={styles.input}
                >
                  <Text style={value ? styles.inputText : styles.placeholderText}>
                    {formatDate(value)}
                  </Text>
                </Pressable>
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                {showDatePicker ? (
                  <DateTimePicker
                    mode="date"
                    onChange={(_event, selectedDate) => {
                      setShowDatePicker(false);
                      if (selectedDate) {
                        onChange(selectedDate);
                      }
                    }}
                    value={value ?? new Date()}
                  />
                ) : null}
              </View>
            )}
          />

          <Controller
            control={control}
            name="time"
            rules={{ required: 'Time is required' }}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <View style={[styles.fieldGroup, styles.dateTimeField]}>
                <Text style={styles.label}>Time</Text>
                <Pressable
                  onPress={() => {
                    setShowTimePicker(true);
                  }}
                  style={styles.input}
                >
                  <Text style={value ? styles.inputText : styles.placeholderText}>
                    {formatTime(value)}
                  </Text>
                </Pressable>
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                {showTimePicker ? (
                  <DateTimePicker
                    mode="time"
                    onChange={(_event, selectedDate) => {
                      setShowTimePicker(false);
                      if (selectedDate) {
                        onChange(selectedDate);
                      }
                    }}
                    value={value ?? new Date()}
                  />
                ) : null}
              </View>
            )}
          />
        </View>

        <Controller
          control={control}
          name="location"
          render={({ field: { onBlur, onChange, value } }) => (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                onBlur={onBlur}
                onChangeText={onChange}
                placeholder="Location"
                style={styles.input}
                value={value}
              />
            </View>
          )}
        />

        <Pressable
          onPress={handleSubmit(onSubmit)}
          style={[buttonStyles.primaryButton, styles.primaryButton]}
        >
          <Text style={buttonStyles.primaryButtonText}>+ Create Event</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: 'white',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
    marginBottom: 10,
    marginHorizontal: -16,
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
    marginLeft: 8,
  },
  fieldGroup: {
    gap: 6,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateTimeField: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#fafafa',
  },
  inputText: {
    fontSize: 16,
  },
  placeholderText: {
    color: '#777',
    fontSize: 16,
  },
  multilineInput: {
    height: 90,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#c62828',
    fontSize: 12,
  },
  primaryButton: {
    marginTop: -4,
  },
});
