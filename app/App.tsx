import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';
import ReservationCalendarScreen from './screens/ReservationCalendarScreen';
import { useAppNavStore } from './store/useAppNavStore';

export default function App() {
  const { screen, activeShopId, isResolving, resolveInitialScreen } = useAppNavStore();

  useEffect(() => {
    resolveInitialScreen();
  }, [resolveInitialScreen]);

  return (
    <>
      {isResolving ? (
        <View style={styles.loading} testID="app-loading">
          <ActivityIndicator />
        </View>
      ) : screen === 'calendar' && activeShopId ? (
        <ReservationCalendarScreen shopId={activeShopId} />
      ) : (
        <ShopOnboardingScreen />
      )}
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
