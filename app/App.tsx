import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import BottomTabBar, { MainTab } from './components/BottomTabBar';
import { todayDateKey } from './lib/date';
import { extractReviewTokenFromUrl, extractShopIdFromUrl, extractStaffInviteCodeFromUrl } from './lib/route';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import CustomerManagementScreen from './screens/CustomerManagementScreen';
import CustomerReservationRequestScreen from './screens/CustomerReservationRequestScreen';
import HomeDashboardScreen from './screens/HomeDashboardScreen';
import NotificationInboxScreen from './screens/NotificationInboxScreen';
import PaymentHistoryScreen from './screens/PaymentHistoryScreen';
import ReservationCalendarScreen from './screens/ReservationCalendarScreen';
import ReviewSubmitScreen from './screens/ReviewSubmitScreen';
import ReviewsScreen from './screens/ReviewsScreen';
import ServiceCatalogScreen from './screens/ServiceCatalogScreen';
import SettingsScreen, { SettingsSubView } from './screens/SettingsScreen';
import ShopInfoScreen from './screens/ShopInfoScreen';
import ShopOnboardingScreen from './screens/ShopOnboardingScreen';
import SmsSettingsScreen from './screens/SmsSettingsScreen';
import SubscriptionScreen from './screens/SubscriptionScreen';
import StaffInviteAcceptScreen from './screens/StaffInviteAcceptScreen';
import StaffManagementScreen from './screens/StaffManagementScreen';
import { useCurrentShopStore } from './store/useCurrentShopStore';
import { useNotificationInboxStore } from './store/useNotificationInboxStore';
import { useReservationCalendarStore } from './store/useReservationCalendarStore';
import { useServiceCatalogStore } from './store/useServiceCatalogStore';
import { useStaffManagementStore } from './store/useStaffManagementStore';

export default function App() {
  const { status, shop, role, staffId, errorMessage, loadCurrentShop, setShop } = useCurrentShopStore();
  const { startPolling, stopPolling, unreadCount } = useNotificationInboxStore();
  const [mainTab, setMainTab] = useState<MainTab>('home');
  const [settingsSubView, setSettingsSubView] = useState<SettingsSubView | 'menu'>('menu');

  // 알림 큐 소비(폴링)는 어떤 탭을 보고 있는지와 무관하게 샵이 확정되는 즉시 시작해서,
  // 오너/직원이 어느 탭에 있든 백그라운드에서 계속 큐를 소비한다(동기 발송 없이).
  useEffect(() => {
    if (shop) {
      startPolling(shop.id);
    }
    return () => stopPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id]);

  // 고객용 예약 신청 링크(?shop_id=... 또는 /reserve/{shop_id})나 직원 초대 링크(?staff_invite=...),
  // 리뷰 작성 링크(?review_token=...)로 들어온 경우 운영자 온보딩/캘린더 대신 각각의 전용 화면을 바로 보여준다.
  // undefined = 아직 초기 URL을 확인하지 못함, null = 해당 링크 아님(운영자/직원 일반 흐름).
  const [customerShopId, setCustomerShopId] = useState<string | null | undefined>(undefined);
  const [staffInviteCode, setStaffInviteCode] = useState<string | null | undefined>(undefined);
  const [reviewToken, setReviewToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      setCustomerShopId(extractShopIdFromUrl(url));
      setStaffInviteCode(extractStaffInviteCodeFromUrl(url));
      setReviewToken(extractReviewTokenFromUrl(url));
    });
  }, []);

  // 직원 초대 링크(staffInviteCode)로 들어온 경우에도 세션이 이미 오너/활성 직원인지
  // 먼저 확인해야 하므로(아래 staffInviteCode 분기 참고) 고객 예약 링크·리뷰 링크가 아닌 한 항상 호출한다.
  // 리뷰 작성은 고객 예약 신청과 동일하게 세션 개념이 아예 없는 순수 익명 진입이라 세션 조회가 필요 없다.
  useEffect(() => {
    if (customerShopId === null && reviewToken === null) {
      loadCurrentShop();
    }
  }, [customerShopId, reviewToken, loadCurrentShop]);

  // 하단 탭바에서 "설정" 탭을 직접 눌렀을 때는 항상 메뉴 목록으로 돌아간다.
  // (홈 화면의 빠른 액션이 설정 하위 화면으로 바로 이동할 때는 이 핸들러를 거치지 않는다.)
  const handleTabChange = (tab: MainTab) => {
    setMainTab(tab);
    if (tab === 'settings') setSettingsSubView('menu');
  };

  const goToCalendarToday = () => {
    useReservationCalendarStore.getState().setSelectedDate(todayDateKey());
    setMainTab('calendar');
  };

  const goToCalendarNewReservation = () => {
    const calendarStore = useReservationCalendarStore.getState();
    calendarStore.setSelectedDate(todayDateKey());
    if (!calendarStore.formVisible) calendarStore.toggleForm();
    setMainTab('calendar');
  };

  const goToServices = () => {
    const serviceStore = useServiceCatalogStore.getState();
    if (!serviceStore.formVisible) serviceStore.toggleForm();
    setSettingsSubView('services');
    setMainTab('settings');
  };

  const goToInviteStaff = () => {
    const staffStore = useStaffManagementStore.getState();
    if (!staffStore.formVisible) staffStore.toggleForm();
    setSettingsSubView('staff');
    setMainTab('settings');
  };

  const goToNotifications = () => setMainTab('notifications');

  // 홈 화면 "매출 확인" 빠른 진입점(outbox/design-notif-calendar-home-polish-2026-08-10.md B절) —
  // 설정 메뉴를 거치지 않고 관리자 대시보드로 바로 이동. settingsSubView==='dashboard' &&
  // currentRole==='owner'일 때만 실제 화면을 렌더링하는 기존 라우팅 가드를 그대로 재사용하므로,
  // 직원 계정이 어떤 경로로든 이 상태에 도달해도 화면은 비어 보인다는 기존 원칙 그대로 유지된다.
  const goToAdminDashboard = () => {
    setSettingsSubView('dashboard');
    setMainTab('settings');
  };

  if (customerShopId === undefined || staffInviteCode === undefined || reviewToken === undefined) {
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

  if (reviewToken) {
    return (
      <>
        <ReviewSubmitScreen reviewToken={reviewToken} />
        <StatusBar style="auto" />
      </>
    );
  }

  if (staffInviteCode) {
    // 세션 상태를 먼저 확인한다: 이미 이 링크로 초대를 수락해 오너/활성 직원인 세션이라면
    // (웹 새로고침, 앱 재실행, 링크 재클릭 등으로 같은 링크에 다시 진입한 경우) 수락 화면을
    // 다시 보여주지 않고 아래 정상 라우팅(홈/캘린더 등)으로 흘려보낸다.
    if (status === 'idle' || status === 'loading') {
      return (
        <View style={styles.centered} testID="app-loading">
          <ActivityIndicator />
        </View>
      );
    }

    if (!shop) {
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
    const currentRole = role ?? 'owner';

    let tabContent;
    if (mainTab === 'home') {
      tabContent = (
        <HomeDashboardScreen
          shop={shop}
          role={currentRole}
          onGoToCalendar={goToCalendarToday}
          onGoToCalendarNewReservation={goToCalendarNewReservation}
          onGoToServices={goToServices}
          onInviteStaff={goToInviteStaff}
          onGoToNotifications={goToNotifications}
          onGoToAdminDashboard={goToAdminDashboard}
        />
      );
    } else if (mainTab === 'calendar') {
      tabContent = <ReservationCalendarScreen shop={shop} role={currentRole} staffId={staffId} />;
    } else if (mainTab === 'customers') {
      tabContent = <CustomerManagementScreen shop={shop} />;
    } else if (mainTab === 'notifications') {
      tabContent = <NotificationInboxScreen shop={shop} />;
    } else if (settingsSubView === 'shopInfo') {
      tabContent = (
        <ShopInfoScreen
          shop={shop}
          role={currentRole}
          onBack={() => setSettingsSubView('menu')}
          onShopUpdated={(fields) => setShop({ ...shop, ...fields })}
        />
      );
    } else if (settingsSubView === 'staff' && currentRole === 'owner') {
      tabContent = <StaffManagementScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'services' && currentRole === 'owner') {
      tabContent = <ServiceCatalogScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'sms' && currentRole === 'owner') {
      tabContent = <SmsSettingsScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'dashboard' && currentRole === 'owner') {
      tabContent = <AdminDashboardScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'payments' && currentRole === 'owner') {
      tabContent = <PaymentHistoryScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'subscription' && currentRole === 'owner') {
      tabContent = <SubscriptionScreen shop={shop} onBack={() => setSettingsSubView('menu')} />;
    } else if (settingsSubView === 'reviews') {
      // 리뷰는 팀 공유(오너+직원 조회), 답글 작성만 화면 내부에서 role로 제한한다.
      tabContent = <ReviewsScreen shop={shop} role={currentRole} onBack={() => setSettingsSubView('menu')} />;
    } else {
      tabContent = <SettingsScreen shop={shop} role={currentRole} onSelect={setSettingsSubView} />;
    }

    content = (
      <View style={styles.tabAppFlex}>
        <View style={styles.tabContentArea}>{tabContent}</View>
        <BottomTabBar active={mainTab} onChange={handleTabChange} unreadNotificationCount={unreadCount} />
      </View>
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
  tabAppFlex: {
    flex: 1,
  },
  tabContentArea: {
    flex: 1,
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
