import Star from 'lucide-react-native/icons/star';
import { StyleSheet, View } from 'react-native';
import {
  PaymentIcon,
  ServiceIcon,
  SettingsDashboardIcon,
  ShopInfoIcon,
  SmsIcon,
  SubscriptionIcon,
  TeamIcon,
  VersionIcon,
} from './icons';
import { colors, tileTint } from '../theme/colors';

// 설정 메뉴 행 아이콘 id (모드 C 전용, docs/design-system.md 6-2절 "설정 메뉴 행 아이콘" 표).
export type SettingsIconId =
  | 'shop-info'
  | 'reviews'
  | 'staff'
  | 'services'
  | 'sms'
  | 'dashboard'
  | 'payments'
  | 'subscription'
  | 'version';

const TILE_SIZE = 44;
const ICON_SIZE = 20;

interface TileSpec {
  bg: string;
  iconColor: string;
}

// outbox/design-settings-icons-2026-08-09.md 2절 표 그대로.
const TILE_SPEC: Record<SettingsIconId, TileSpec> = {
  'shop-info': { bg: tileTint.blueBg, iconColor: tileTint.blue },
  sms: { bg: tileTint.blueBg, iconColor: tileTint.blue }, // 샵 정보와 동일 톤 재사용
  reviews: { bg: tileTint.ratingBg, iconColor: colors.rating }, // 아이콘 색은 기존 rating 토큰 재사용
  staff: { bg: tileTint.violetBg, iconColor: tileTint.violet },
  services: { bg: tileTint.pinkBg, iconColor: tileTint.pink },
  payments: { bg: tileTint.tealBg, iconColor: tileTint.teal },
  dashboard: { bg: tileTint.tealBg, iconColor: tileTint.teal }, // 결제 내역과 동일 톤("매출/정산" 그룹)
  subscription: { bg: tileTint.peachBg, iconColor: tileTint.peach },
  version: { bg: colors.neutralSurface, iconColor: colors.ink400 }, // 신규 토큰 없음
};

interface SettingsIconTileProps {
  id: SettingsIconId;
  testID?: string;
}

// 설정 메뉴 행 전용 44px 원형 타일(항목별 파스텔 틴트 배경 + 20px 라인 아이콘). 다른 화면에도
// 재사용하기 쉽도록 공용 헬퍼로 분리(outbox/design-settings-icons-2026-08-09.md 9절 권고).
export default function SettingsIconTile({ id, testID }: SettingsIconTileProps) {
  const spec = TILE_SPEC[id];
  return (
    <View style={[styles.tile, { backgroundColor: spec.bg }]} testID={testID}>
      {renderIcon(id, spec.iconColor)}
    </View>
  );
}

function renderIcon(id: SettingsIconId, color: string) {
  switch (id) {
    case 'shop-info':
      return <ShopInfoIcon color={color} size={ICON_SIZE} />;
    case 'sms':
      return <SmsIcon color={color} size={ICON_SIZE} />;
    case 'reviews':
      // 채워지지 않은 상태이므로 outline(fill='none') — 채워진 별(StarRating)과 구분(4절).
      // 레지스트리 "재사용" 규칙대로 `rating` id의 lucide `star`를 그대로 쓴다.
      return <Star color={color} size={ICON_SIZE} />;
    case 'staff':
      return <TeamIcon color={color} size={ICON_SIZE} filled={false} />;
    case 'services':
      return <ServiceIcon color={color} size={ICON_SIZE} />;
    case 'payments':
      return <PaymentIcon color={color} size={ICON_SIZE} />;
    case 'dashboard':
      return <SettingsDashboardIcon color={color} size={ICON_SIZE} />;
    case 'subscription':
      return <SubscriptionIcon color={color} size={ICON_SIZE} />;
    case 'version':
      return <VersionIcon color={color} size={ICON_SIZE} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: TILE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
