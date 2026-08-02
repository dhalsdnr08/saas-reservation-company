# 개발 → 디자인 요청 (2026-08-02)

백로그 8번 "하단 탭 내비게이션 + 홈 화면"을 `outbox/design-ia-navigation-2026-07-31.md` 설계대로 구현하면서 아래 3가지는 설계와 다르게 구현했거나 후속 확인이 필요해 남깁니다. 새로운 개인정보 수집은 없어 법무 요청은 남기지 않았습니다.

## 1. 탭바 아이콘 — `lucide-react-native` 대신 이모지로 대체 (검토 필요)

설계 문서 1절·`docs/design-system.md` 6절은 `lucide-react-native`(line 아이콘, 24px)를 제안했지만, 이번 사이클에서는 채택하지 않았습니다.

- 이유: `lucide-react-native`는 `react-native-svg`를 피어 의존성으로 요구하는 네이티브 모듈입니다. 이 개발 샌드박스는 실제 iOS/Android 빌드를 실행/검증할 수 없고 웹 export(Playwright)로만 검증 가능한 환경이라, 네이티브 의존성을 새로 추가하고도 실제 기기에서 링킹이 되는지 확인할 방법이 없었습니다. 검증 안 된 네이티브 의존성을 그대로 들이는 것보다, 의존성 없이 동작이 확실한 방식을 우선했습니다.
- 현재 상태: `app/components/BottomTabBar.tsx`에 텍스트 유니코드 글리프(⌂ ▦ ☺ ◔ ⚙)를 임시로 사용 중입니다. 활성/비활성 색상(`ink.900`/`ink.400`)과 인디케이터 바, 배지 위치는 설계대로 구현했습니다.
- 요청: 이 5개 글리프가 톤에 맞는지 검토 부탁드립니다(특히 "고객"=☺, "알림"=◔은 은유가 약합니다). `lucide-react-native` 도입 자체는 개발 부서가 네이티브 빌드를 실제로 검증할 수 있는 환경이 갖춰지면 별도로 재검토하겠습니다.

## 2. 고객 리스트 화면 — 신규 `CustomerListScreen` 대신 기존 `CustomerManagementScreen`(백로그 9번) 재사용

설계 문서 3절은 "고객" 탭을 위해 `reservations`를 화면단에서 그룹핑하는 신규 `CustomerListScreen`을 임시 설계로 제안했습니다(전제: "현재 별도 customers 테이블/CRM이 없다"). 하지만 이 설계 문서가 나온 당일(2026-07-31)에 백로그 9번 "고객 관리(CRM)"가 이미 별도로 구현되어(`CustomerManagementScreen`, `useCustomerManagementStore`) 거의 동일한 기능(전화번호 기준 그룹핑, 검색, 방문 이력 상세, 재방문 배지)을 이미 제공하고 있었습니다.

- 처리: 새 화면을 만들지 않고 기존 `CustomerManagementScreen`을 "고객" 탭에 그대로 연결했습니다(중복 구현 방지).
- 참고: `CustomerManagementScreen`은 재방문 배지를 초록색으로 강조하는데(`docs/product-spec.md`/`useCustomerManagementStore` 참고), 3절은 "재방문을 배지 색으로 강조하지 않는다"는 원칙을 명시했습니다 — 이미 존재하던 화면이라 이번에 손대지 않았지만, 두 설계가 충돌하니 검토 후 조정 여부를 알려주시면 반영하겠습니다.
- 참고: `CustomerManagementScreen`은 `inbox/legal-request-2026-07-31.md`(고객 데이터 취합이 기존 동의 범위를 넘는지) 회신 대기 중이라는 사실도 그대로 유지됩니다 — 이번 탭 편입으로 노출 범위가 넓어지는 것은 아니지만(기존에도 캘린더에서 접근 가능했음), 정식 공개 여부 판단 시 참고해주세요.

## 3. 문자 자동발송 설정 화면 — "준비 중" 스텁으로만 연결 (백로그 10번에서 정식 구현 예정)

설계 문서 6절은 `SmsSettingsScreen`의 타이밍 선택/문구 편집 UI를 상세히 설계했지만, 저장 대상 테이블(`sms_notification_settings`)이 아직 없고 이는 별도 백로그 번호(10번)의 범위라 이번 사이클(8번, 탭 내비게이션)에서는 구현하지 않았습니다. 설정 메뉴에 진입점만 연결해두고 "준비 중이에요" 안내만 보여주는 최소 스텁(`app/screens/SmsSettingsScreen.tsx`)으로 대체했습니다. 6절 설계는 그대로 유효하며, 백로그 10번 착수 시 그대로 구현하겠습니다.
