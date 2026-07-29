import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { extractShopIdFromUrl, extractStaffInviteCodeFromUrl } from './lib/route';
import CustomerReservationRequestScreen from './screens/CustomerReservationRequestScreen';
import ReservationCalendarScreen from './screens/ReservationCalendarScreen';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';
import StaffInviteAcceptScreen from './screens/StaffInviteAcceptScreen';
import StaffManagementScreen from './screens/StaffManagementScreen';
import { useCurrentShopStore } from './store/useCurrentShopStore';

type OwnerView = 'calendar' | 'staff';

export default function App() {
  const { status, shop, role, staffId, errorMessage, loadCurrentShop, setShop } = useCurrentShopStore();
  const [ownerView, setOwnerView] = useState<OwnerView>('calendar');

  // 고객용 예약 신청 링크(?shop_id=... 또는 /reserve/{shop_id})나 직원 초대 링크(?staff_invite=...)로
  // 들어온 경우 운영자 온보딩/캘린더 대신 각각의 전용 화면을 바로 보여준다.
  // undefined = 아직 초기 URL을 확인하지 못함, null = 해당 링크 아님(운영자/직원 일반 흐름).
  const [customerShopId, setCustomerShopId] = useState<string | null | undefined>(undefined);
  const [staffInviteCode, setStaffInviteCode] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      setCustomerShopId(extractShopIdFromUrl(url));
      setStaffInviteCode(extractStaffInviteCodeFromUrl(url));
    });
  }, []);

  useEffect(() => {
    if (customerShopId === null && staffInviteCode === null) {
      loadCurrentShop();
    }
  }, [customerShopId, staffInviteCode, loadCurrentShop]);

  if (customerShopId === undefined || staffInviteCode === undefined) {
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

  if (staffInviteCode) {
    return (
      <>
        <StaffInviteAcceptScreen
          inviteCode={staffInviteCode}
          onAccepted={() => {
            setStaffInviteCode(null);
            loadCurrentShop();
          }}
        />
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
  } else if (role === 'owner' && ownerView === 'staff') {
    content = <StaffManagementScreen shop={shop} onBack={() => setOwnerView('calendar')} />;
  } else {
    content = (
      <ReservationCalendarScreen
        shop={shop}
        role={role ?? 'owner'}
        staffId={staffId}
        onManageStaff={role === 'owner' ? () => setOwnerView('staff') : undefined}
      />
    );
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
