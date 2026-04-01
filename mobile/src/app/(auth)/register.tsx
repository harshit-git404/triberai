import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';

import { register } from '../../features/auth/api/auth.api';
import { authStore } from '../../features/auth/store/auth.store';
import { buttonStyles } from '../../utils/buttonStyles';

type RegisterFormValues = {
  name: string;
  email: string;
  password: string;
};

export default function RegisterScreen() {
  const { control, handleSubmit } = useForm<RegisterFormValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await register(values);
      await authStore.login(values.email, values.password);
      router.replace('/(app)/chat');
    } catch (error) {
      console.log('register failed', error);
    }
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Register</Text>

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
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
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Email"
            style={styles.input}
            value={value}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Password"
            secureTextEntry
            style={styles.input}
            value={value}
          />
        )}
      />

      <Pressable onPress={onSubmit} style={[buttonStyles.primaryButton, styles.buttonSpacing]}>
        <Text style={buttonStyles.primaryButtonText}>Register</Text>
      </Pressable>

      <Link href="/(auth)/login" style={styles.link}>
        Go to login
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  buttonSpacing: {
    marginTop: -4,
  },
  link: {
    fontSize: 16,
    marginTop: 12,
  },
});
