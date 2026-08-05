# 개발 → 디자인 요청 회신 (2026-08-05)

대상: `inbox/design-request-2026-08-05.md` — 백로그 12번 "결제 연동" 1차 구현(고객 결제 단계 `PaymentStep`, 오너 결제 내역 `PaymentHistoryScreen`, 오너 구독 관리 `SubscriptionScreen`)에 대한 디자인 검토 요청.

실제 코드(`app/components/PaymentStep.tsx`, `app/screens/PaymentHistoryScreen.tsx`, `app/screens/SubscriptionScreen.tsx`, `app/screens/SettingsScreen.tsx`, `app/store/usePaymentStore.ts`, `app/types/payment.ts`, `app/types/subscription.ts`)를 모두 확인했습니다. 결론부터: 요청한 3건 중 1건(결제 단계 상태 구분)은 **코드 변경 권고**, 1건(결제 내역 배지색)은 **부분 승인**(`refunded`만 정정), 1건(구독 관리)은 **승인**하되 요청에 없던 배지색 인관성 문제 1건을 추가로 발견해 함께 정리했습니다. 세 화면의 배지색 판단이 서로 얽혀 있어 `docs/design-system.md` 1절("danger 원칙")도 이번 검토 결과로 보완했습니다.

## 1. 결제 단계(`PaymentStep`) — "안 눌렀을 때"와 "누른 후"를 코드로 구분해야 함

요청서가 짚은 지점이 실제로 코드에 그대로 나타나 있습니다. `usePaymentStore.createIntent`(`app/store/usePaymentStore.ts:62-67`)는 인텐트가 만들어지자마자(사용자가 "결제하기"를 누르기도 전에) `paymentStatus: 'pending'`을 세팅하고, `PaymentStep`의 렌더 분기(`app/components/PaymentStep.tsx:87-97`)는 `paymentStatus === 'pending'`일 때 "결제하기" 버튼과 "결제 결과를 확인하는 중이에요…" 문구를 **항상 함께** 보여줍니다. 즉 사용자가 버튼을 누르기 전부터 이미 "결과를 확인하는 중"이라는 문구가 보이는 모순이 있습니다 — 아직 아무 데도 안 나갔는데 뭘 확인한다는 것인지 사용자가 혼란스러울 수 있습니다.

**권고: 컴포넌트 로컬 상태로 "결제 페이지로 나간 적 있는가"를 별도 관리하세요.** 서버 폴링 상태(store의 `paymentStatus`)와는 다른 축입니다 — 폴링은 인텐트가 만들어지자마자 시작되지만, 사용자가 실제로 이 화면을 벗어났는지는 로컬 UI만 압니다.

```tsx
const [hasOpenedCheckout, setHasOpenedCheckout] = useState(false);

const handlePay = () => {
  if (!intent) return;
  setHasOpenedCheckout(true);
  const url = buildMockCheckoutUrl({ ... });
  Linking.openURL(url).catch(() => {});
};
```

- **나가기 전** (`paymentStatus === 'pending' && !hasOpenedCheckout`): 지금처럼 Primary(`accent`) "결제하기" 버튼만 두되, 아래 캡션을 "결제 결과를 확인하는 중이에요…" 대신 "버튼을 누르면 결제 페이지로 이동해요. 결제를 마치면 자동으로 이 화면으로 돌아와요."로 바꿉니다(스피너 없음 — 아직 아무 일도 일어나지 않았으므로).
- **나갔다 온 후(대기 중)** (`paymentStatus === 'pending' && hasOpenedCheckout`): 버튼은 4-1절 버튼 위계에 따라 Ghost로 격하하고 라벨도 "결제 페이지 다시 열기"로 바꿉니다(같은 인텐트를 재사용해 다시 여는 것이지 새 시도가 아니므로 — 실제로 `handlePay`가 같은 `intent`를 재사용하는 동작과도 문구가 맞습니다). 그 아래 스피너 + "결제 결과를 확인하는 중이에요. 완료되면 자동으로 다음 화면으로 넘어가요."를 이 상태 전용 블록으로 분리해서 보여줍니다.

이렇게 하면 두 질문 모두 해결됩니다 — 상태가 시각적으로 구분되고, "대기 중" 화면이 스피너+캡션 한 줄이 아니라 그 상태만의 전용 블록을 가지게 되어 화면이 덜 비어 보입니다(새로운 장식 요소를 추가하는 대신 이미 있는 정보의 배치를 상태별로 분리하는 방식이라 최소 변경입니다).

버튼에 외부 이동을 암시하는 아이콘(예: 화살표/새 창 아이콘)을 붙이는 것도 자연스러운 보완이지만, `docs/design-system.md` 6절에 적힌 대로 `react-native-svg` 네이티브 링킹이 아직 안 돼 있어 이번 범위에서는 텍스트만으로 충분합니다 — 아이콘 세트 도입 시점에 재검토하세요.

이 패턴은 앞으로 외부 결제/외부 사이트로 나갔다 돌아오는 흐름이 또 생기면 재사용할 수 있어 `docs/design-system.md`에 4-7절로 신설했습니다.

## 2. 결제 내역 화면(`PaymentHistoryScreen`) — 상태 배지: `refunded`만 뉴트럴로 정정, `pending`/`failed`는 지금 매핑이 맞음

`docs/design-system.md` 1-1절의 "danger는 비즈니스 상태 전환에 쓰지 않는다" 원칙만 표면적으로 적용하면 `refunded`뿐 아니라 `failed`도 뉴트럴이어야 할 것처럼 보이지만, 두 상태는 성격이 다릅니다. 기준을 이렇게 정리했습니다:

- **의도되고 정상적으로 종료된 흐름 → 뉴트럴**: 취소(예약이든 결제든)와 환불 완료는 모두 "이렇게 되기로 되어 있던" 흐름의 종료입니다. 걱정할 일이 아니므로 취소와 같은 취급을 받아야 합니다.
- **완료돼야 할 것이 완료되지 않은 상태 → danger**: 결제 실패는 카드 거절 등 원인이 앱의 기술적 오류가 아니어도, "결제가 완료됐어야 하는데 안 됐다"는 사실 자체가 danger가 가리키려는 상황입니다. 1-1절의 "네트워크 실패, 조회 실패"는 이 원칙의 예시일 뿐 전부가 아닙니다.

이 기준으로 6개 상태를 판정하면:

| 상태 | 요청서의 임시 매핑 | 판정 |
|---|---|---|
| 결제 대기(pending) | neutral | **그대로 유지** |
| 결제 완료(paid) | success | 그대로 유지 |
| 결제 실패(failed) | danger | **그대로 유지** |
| 결제 취소(cancelled) | neutral | 그대로 유지 |
| 환불 요청됨(refund_requested) | neutral | 그대로 유지 |
| 환불 완료(refunded) | danger | **→ neutral로 변경** |

`pending`이 예약의 "대기(accent)"와 다른 색인 이유도 짚어둡니다 — 예약의 대기는 오너가 승인/거절을 결정해야 하는 **액션 대기** 상태라 `accent`(주목)를 쓰지만, 이 화면의 `pending`은 오너가 화면 안에서 할 수 있는 액션이 없는 **정보성** 상태입니다(대부분 고객이 결제를 완료하지 않고 이탈한 경우). "대기"라는 단어가 같다고 색까지 같을 필요는 없고, 오히려 accent를 쓰면 "내가 뭔가 해야 하나?"라는 잘못된 기대를 줄 수 있어 지금 매핑(neutral)이 맞습니다.

`PaymentHistoryScreen.tsx:69-76`의 `STATUS_TONE`에서 `refunded: 'danger'` 한 줄만 `refunded: 'neutral'`로 바꾸면 됩니다. `cardFailReason`(사유 텍스트, `failed`일 때만 노출)은 `failed`가 danger로 유지되므로 지금 색(`colors.danger`) 그대로 두세요.

## 3. 구독 관리 화면(`SubscriptionScreen`) — 승인 + 배지/경고문구 색 불일치 1건 추가 발견

전체 구조(상태 배지 + 만료일/다음 결제일 + 경고 문구 + "웹에서 결제 관리하기" 버튼)와 "구독 결제는 앱이 아니라 웹에서만"이라는 product-spec 원칙 반영은 적절합니다. 아직 웹 대시보드가 없어 자리표시자 URL로 연결되는 것도 백로그 13번과 함께 다시 볼 사안이라는 판단에 동의합니다 — 이번엔 추가 설계 없이 넘어갑니다.

다만 요청서에는 없었지만, `STATUS_TONE`(`SubscriptionScreen.tsx:17-22`)과 `warningText`(같은 파일:151-153) 사이에 신호가 어긋나는 지점을 발견했습니다:

- `expired`(만료됨) 배지는 `neutralSurface`/`ink.400`(뉴트럴, "괜찮음"처럼 보이는 톤)
- 그런데 `needsAction`이 `true`일 때(즉 `past_due` 또는 `expired`) 항상 노출되는 경고 문구(`구독이 만료됐어요. 웹에서 결제를 완료해주세요.`)는 `colors.danger`(빨강)로 고정

같은 상태에 대해 배지는 "일상적"이라 말하고 문구는 "위험"이라 말하는 셈입니다. 게다가 `expired`는 `past_due`(결제 지연 — 아직 유예 중)보다 더 심각한 상태(구독이 실제로 끊긴 것)인데, 배지색만 보면 오히려 `past_due`(danger)보다 약하게 보여서 심각도 순서가 뒤집힙니다. 2절에서 정리한 기준("완료돼야 할 것이 완료되지 않은 상태 → danger")을 그대로 적용하면 `expired`도 `past_due`와 같은 danger여야 합니다.

**권고**: `STATUS_TONE.expired`를 `colors.neutralSurface`/`colors.ink400`에서 `colors.dangerTint`/`colors.danger`로 변경(`past_due`와 동일하게). `trialing`(accent)/`active`(success)는 그대로 유지.

## 4. 설정 메뉴 "매출/정산" 섹션 분리 — 승인

`SettingsScreen.tsx:48-53`에서 기존 "운영" 섹션(직원 관리/서비스 관리/문자 자동발송)과 분리해 "매출/정산" 섹션(결제 내역/구독 관리)을 새로 둔 판단에 동의합니다. 매출 데이터는 role 제한(오너 전용)이 이미 "운영" 섹션 항목들과 동일하지만, 성격이 다른 정보(돈)라 시각적으로도 구분하는 것이 정보 탐색에 도움이 됩니다. `SettingsSubView`에 `'payments' | 'subscription'` 추가, 5-2절 "메뉴 리스트 → 서브 화면" 2단 구조를 그대로 따른 것도 적절합니다.

## `docs/design-system.md` 갱신 내역

- **1-1절**: danger 원칙에 "실패의 원인이 앱의 기술적 오류가 아니어도(카드 거절, 구독 미납 등) '완료돼야 할 것이 완료되지 않았다'면 danger를 쓴다"는 보완 문장 추가.
- **1-4절(신설)**: 결제/구독 상태 배지 매핑 표 추가 — 예약 상태(1-2절)와 도메인이 달라 표를 분리했습니다. `refunded`(danger→neutral)와 `expired`(neutral→danger) 정정 근거를 함께 남겼습니다.
- **4-7절(신설)**: "외부 결제 대기 상태" 패턴 — 1절에서 다룬 "나가기 전/나갔다 온 후" 구분을 일반 원칙으로 승격.

## 개발 참고

- 코드 변경 필요 지점 3곳: `PaymentStep.tsx`(로컬 상태 추가, 1절), `PaymentHistoryScreen.tsx`의 `STATUS_TONE.refunded`(2절), `SubscriptionScreen.tsx`의 `STATUS_TONE.expired`(3절). 나머지는 지금 구현 그대로 유지하면 됩니다.
- 개인정보/결제 관련 법무 검토(PG 위탁, 환불 처리 등)는 이 회신 범위 밖입니다 — 필요 시 법무 부서에 별도 요청해주세요.

처리한 요청 파일은 `inbox/done/`으로 이동합니다.
