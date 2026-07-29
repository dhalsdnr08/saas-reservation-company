import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { extractShopIdFromUrl } from './lib/route';
import CustomerReservationRequestScreen from './screens/CustomerReservationRequestScreen';
import ReservationCalendarScreen from './screens/ReservationCalendarScreen';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';
import { useCurrentShopStore } from './store/useCurrentShopStore';

export default function App() {
  const { status, shop, errorMessage, loadCurrentShop, setShop } = useCurrentShopStore();

  // 고객용 예약 신청 링크(?shop_id=... 또는 /reserve/{shop_id})로 들어온 경우 운영자 온보딩/캘린더 대신
  // 고객 화면을 바로 보여준다. undefined = 아직 초기 URL을 확인하지 못함, null = 고객 링크 아님(운영자 흐름).
  const [customerShopId, setCustomerShopId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      setCustomerShopId(extractShopIdFromUrl(url));
    });
  }, []);

  useEffect(() => {
    if (customerShopId === null) {
      loadCurrentShop();
    }
  }, [customerShopId, loadCurrentShop]);

  if (customerShopId === undefined) {
    return (
      <View style={styles.centered} testID="app-loading">
        <ActivityIndicator />
      </View>
    );
  }

  if (customerShopId) {
    return (
      <>
        <CustomerReservationRequestScreen shopId={customerShopId} />
        <StatusBar style="auto" />
      </>
    );
  }

  let content;

  if (status === 'idle' || status === 'loading') {
    content = (
      <View style={styles.centered} testID="app-loading">
        <ActivityIndicator />
      </View>
    );
  } else if (status === 'error') {
    content = (
      <View style={styles.centered} testID="app-error">
        <Text style={styles.errorText}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={loadCurrentShop} testID="app-retry">
          <Text style={styles.retryButtonText}>다시 시도</Text>
        </Pressable>
      </View>
    );
  } else if (!shop) {
    content = <ShopOnboardingScreen onShopCreated={setShop} />;
  } else {
    content = <ReservationCalendarScreen shop={shop} />;
  }

  return (
    <>
      {content}
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
