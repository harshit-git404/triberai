import DateTimePicker from '@react-native-community/datetimepicker';
import { Controller, useForm } from 'react-hook-form';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  createEvent,
  type CreateEventInput,
} from '../../../features/events/api/events.api';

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
    <View style={styles.container}>
      <Text style={styles.title}>Create Event</Text>

      <Controller
        control={control}
        name="title"
        rules={{ required: 'Title is required' }}
        render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => (
          <View style={styles.fieldGroup}>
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
            <TextInput
              multiline
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder="Description"
              style={[styles.input, styles.multilineInput]}
              textAlignVertical="top"
              value={value}
            />
          </View>
        )}
      />

      <Controller
        control={control}
        name="date"
        rules={{ required: 'Date is required' }}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <View style={styles.fieldGroup}>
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
          <View style={styles.fieldGroup}>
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

      <Controller
        control={control}
        name="location"
        render={({ field: { onBlur, onChange, value } }) => (
          <View style={styles.fieldGroup}>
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

      <Pressable onPress={handleSubmit(onSubmit)} style={styles.button}>
        <Text>Create Event</Text>
      </Pressable>

      <Pressable
        onPress={() => {
          router.back();
        }}
        style={styles.button}
      >
        <Text>Cancel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
  },
  inputText: {
    fontSize: 16,
  },
  placeholderText: {
    color: '#777',
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 120,
  },
  errorText: {
    color: '#c62828',
    fontSize: 12,
  },
  button: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
});
