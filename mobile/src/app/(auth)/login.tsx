import { Controller, useForm } from 'react-hook-form';
import { Button, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';

import { authStore } from '../../features/auth/store/auth.store';

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginScreen() {
  const { control, handleSubmit } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authStore.login(values.email, values.password);
      router.replace('/(app)/index');
    } catch (error) {
      console.log('login failed', error);
    }
  });

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 16, gap: 12 }}>
      <Text>Login</Text>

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
            style={{ borderWidth: 1, padding: 12 }}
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
            style={{ borderWidth: 1, padding: 12 }}
            value={value}
          />
        )}
      />

      <Button onPress={onSubmit} title="Login" />

      <Link href="/(auth)/register">Go to register</Link>
    </View>
  );
}
