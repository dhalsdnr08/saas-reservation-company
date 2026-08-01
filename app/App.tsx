import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import BottomTabBar, { TabName } from './components/BottomTabBar';
import { todayDateKey } from './lib/date';
import { extractShopIdFromUrl, extractStaffInviteCodeFromUrl } from './lib/route';
import CustomerManagementScreen from './screens/CustomerManagementScreen';
import CustomerReservationRequestScreen from './screens/CustomerReservationRequestScreen';
import HomeDashboardScreen from './screens/HomeDashboardScreen';
import NotificationInboxScreen from './screens/NotificationInboxScreen';
import ReservationCalendarScreen from './screens/ReservationCalendarScreen';
import ServiceCatalogScreen from './screens/ServiceCatalogScreen';
import SettingsScreen from './screens/SettingsScreen';
import ShopInfoScreen from './screens/ShopInfoScreen';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';
import StaffInviteAcceptScreen from './screens/StaffInviteAcceptScreen';
import StaffManagementScreen from './screens/StaffManagementScreen';
import { useCurrentShopStore } from './store/useCurrentShopStore';
import { useNotificationInboxStore } from './store/useNotificationInboxStore';
import { useReservationCalendarStore } from './store/useReservationCalendarStore';

// 설정 탭은 메뉴 목록 -> 하위 화면(샵 정보/직원 관리/서비스 관리)의 2단 구조를 갖는다
// (docs/design-system.md 5-2절: 탭 화면은 뒤로가기 없이 진입, 그 안의 서브 화면만 뒤로가기를 갖는다).
type SettingsSubView = 'menu' | 'shopInfo' | 'staff' | 'services';

export default function App() {
  const { status, shop, role, staffId, errorMessage, loadCurrentShop, setShop, updateShop } = useCurrentShopStore();
  const { startPolling, stopPolling, unreadCount } = useNotificationInboxStore();
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [settingsSubView, setSettingsSubView] = useState<SettingsSubView>('menu');

  // 알림 큐 소비(폴링)는 어떤 탭을 보고 있는지와 무관하게 샵이 확정되는 즉시 시작해서,
  // 오너/직원이 어느 탭에 있든 백그라운드에서 계속 큐를 소비한다(동기 발송 없이).
  useEffect(() => {
    if (shop) {
      startPolling(shop.id);
    }
    return () => stopPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id]);

  // 고객용 예약 신청 링크(?shop_id=... 또는 /reserve/{shop_id})나 직원 초대 링크(?staff_invite=...)로
  // 들어온 경우 운영자 온보딩/탭 내비게이션 대신 각각의 전용 화면을 바로 보여준다.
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

  function selectTab(tab: TabName) {
    setActiveTab(tab);
    if (tab === 'settings') setSettingsSubView('menu');
  }

  function goToSettingsSubView(subView: SettingsSubView) {
    setSettingsSubView(subView);
    setActiveTab('settings');
  }

  // 홈 대시보드의 "오늘 예약 요약 카드"/빈 상태 액션: 캘린더 탭으로 이동하며 오늘 날짜를 선택 상태로 되돌린다.
  function goToCalendarToday() {
    useReservationCalendarStore.getState().setSelectedDate(todayDateKey());
    setActiveTab('calendar');
  }

  // 홈 대시보드의 "+ 새 예약" 빠른 액션: 오늘 날짜로 이동 + 예약 등록 폼을 바로 연다.
  function goToNewReservation() {
    const reservationStore = useReservationCalendarStore.getState();
    reservationStore.setSelectedDate(todayDateKey());
    reservationStore.openForm();
    setActiveTab('calendar');
  }

  let content;
  let showTabBar = false;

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
    showTabBar = true;
    const effectiveRole = role ?? 'owner';

    if (activeTab === 'home') {
      content = (
        <HomeDashboardScreen
          shop={shop}
          role={effectiveRole}
          onOpenCalendarToday={goToCalendarToday}
          onOpenNewReservation={goToNewReservation}
          onOpenServices={() => goToSettingsSubView('services')}
          onOpenStaffInvite={() => goToSettingsSubView('staff')}
          onOpenNotifications={() => setActiveTab('notifications')}
        />
      );
    } else if (activeTab === 'calendar') {
      content = <ReservationCalendarScreen shop={shop} role={effectiveRole} staffId={staffId} />;
    } else if (activeTab === 'customers') {
      content = <CustomerManagementScreen shop={shop} />;
    } else if (activeTab === 'notifications') {
      content = <NotificationInboxScreen shop={shop} />;
    } else if (settingsSubView === 'shopInfo') {
      content = (
        <ShopInfoScreen
          shop={shop}
          role={effectiveRole}
          onBack={() => setSettingsSubView('menu')}
          onUpdated={updateShop}
        />
      );
    } else if (settingsSubView === 'staff' && effectiveRole === 'owner') {
      content = <StaffManagementScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'services' && effectiveRole === 'owner') {
      content = <ServiceCatalogScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else {
      content = (
        <SettingsScreen
          shop={shop}
          role={effectiveRole}
          onOpenShopInfo={() => setSettingsSubView('shopInfo')}
          onOpenStaff={() => setSettingsSubView('staff')}
          onOpenServices={() => setSettingsSubView('services')}
        />
      );
    }
  }

  return (
    <>
      <View style={styles.appFlex}>
        <View style={styles.screenArea}>{content}</View>
        {showTabBar ? (
          <BottomTabBar activeTab={activeTab} onSelectTab={selectTab} unreadNotificationCount={unreadCount} />
        ) : null}
      </View>
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  appFlex: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
  },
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
