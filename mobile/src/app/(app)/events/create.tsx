import { Controller, useForm } from 'react-hook-form';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type CreateEventFormValues = {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
};

export default function CreateEventScreen() {
  const { control, handleSubmit } = useForm<CreateEventFormValues>({
    defaultValues: {
      title: '',
      description: '',
      date: '',
      time: '',
      location: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    console.log('Create event', values);
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Event</Text>

      <Controller
        control={control}
        name="title"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Title"
            style={styles.input}
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            multiline
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Description"
            style={[styles.input, styles.multilineInput]}
            textAlignVertical="top"
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="date"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Date"
            style={styles.input}
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="time"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Time"
            style={styles.input}
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="location"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Location"
            style={styles.input}
            value={value}
          />
        )}
      />

      <Pressable onPress={onSubmit} style={styles.button}>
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
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
  },
  multilineInput: {
    minHeight: 120,
  },
  button: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
});
