import { StyleSheet, Text, View } from 'react-native';

export default function VisitsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Visits screen</Text>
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
