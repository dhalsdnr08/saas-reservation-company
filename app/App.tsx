import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';

export default function App() {
  return (
    <View style={styles.container}>
      <ShopOnboardingScreen />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
