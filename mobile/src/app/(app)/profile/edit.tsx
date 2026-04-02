import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authStore, useAuthState } from '../../../features/auth/store/auth.store';
import { updateProfile } from '../../../features/profile/api/profile.api';
import { buttonStyles } from '../../../utils/buttonStyles';

type EditProfileFormValues = {
  name: string;
  bio: string;
  interests: string;
};

export default function EditProfileScreen() {
  const { user } = useAuthState();

  const { control, handleSubmit } = useForm<EditProfileFormValues>({
    defaultValues: {
      name: user?.name ?? '',
      bio: user?.bio ?? '',
      interests: user?.interests?.join(', ') ?? '',
    },
  });

  const onSave = handleSubmit(async (values) => {
    if (!user) {
      return;
    }

    const updatedUser = await updateProfile(user.id, {
      name: values.name,
      bio: values.bio,
      interests: values.interests,
    });

    console.log('Profile updated', updatedUser);
    authStore.updateUser(updatedUser);
    router.back();
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              router.back();
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back-outline" size={22} color="#111" />
          </Pressable>
          <Text style={styles.title}>Edit Profile</Text>
        </View>

        <Controller
          control={control}
          name="name"
          render={({ field: { onBlur, onChange, value } }) => (
            <TextInput
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder="Name"
              style={styles.input}
              value={value}
            />
          )}
        />

        <Controller
          control={control}
          name="bio"
          render={({ field: { onBlur, onChange, value } }) => (
            <TextInput
              multiline
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder="Bio"
              style={[styles.input, styles.multilineInput]}
              textAlignVertical="top"
              value={value}
            />
          )}
        />

        <Controller
          control={control}
          name="interests"
          render={({ field: { onBlur, onChange, value } }) => (
            <TextInput
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder="Interests (comma separated)"
              style={styles.input}
              value={value}
            />
          )}
        />

        <Pressable onPress={onSave} style={[buttonStyles.primaryButton, styles.primaryButtonSpacing]}>
          <Text style={buttonStyles.primaryButtonText}>Save Profile</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            router.back();
          }}
          style={[buttonStyles.secondaryButton, styles.secondaryButtonSpacing]}
        >
          <Text style={buttonStyles.secondaryButtonText}>Cancel</Text>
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
    padding: 24,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
    marginHorizontal: -24,
    marginBottom: 10,
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
    marginLeft: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  multilineInput: {
    minHeight: 120,
  },
  primaryButtonSpacing: {
    marginTop: -4,
  },
  secondaryButtonSpacing: {
    marginTop: 12,
  },
});
