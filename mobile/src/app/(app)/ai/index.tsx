import { StyleSheet, Text, View } from 'react-native';

export default function AiScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>AI screen</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  text: {
    fontSize: 18,
  },
});
