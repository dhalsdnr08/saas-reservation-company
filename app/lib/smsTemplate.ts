// SmsSettingsScreen 문구 편집에서 공용으로 쓰는 변수 삽입/미리보기/유효성 검증.
// 실제 발송 시 값 치환은 서버(0009 render_sms_template SQL 함수)가 담당하며, 여기서는 미리보기 표시와
// 저장 전 클라이언트 유효성 검증만 다룬다(서버는 별개로 동일 원칙을 신뢰하지 않고 그대로 저장한다 —
// 저장 자체를 막는 것은 이 클라이언트 검증의 역할).
export const SMS_TEMPLATE_VARIABLES = ['{고객명}', '{서비스명}', '{예약시각}', '{샵이름}'] as const;

const PREVIEW_VALUES: Record<(typeof SMS_TEMPLATE_VARIABLES)[number], string> = {
  '{고객명}': '홍길동',
  '{서비스명}': '커트',
  '{예약시각}': '8월 6일 14:00',
  '{샵이름}': 'OO샵',
};

export function renderSmsTemplatePreview(template: string): string {
  return SMS_TEMPLATE_VARIABLES.reduce(
    (acc, variable) => acc.split(variable).join(PREVIEW_VALUES[variable]),
    template
  );
}

export const SMS_TEMPLATE_MAX_LENGTH = 200;
export const SMS_TEMPLATE_LONG_THRESHOLD = 90;

// 저장 전 정책 검증: 활성화된 문구는 비어있지 않아야 하고, 예약 시각 변수를 포함해야 하며(시각 없는 안내문은
// 리마인드/상태 알림으로서 의미가 없다고 판단), 길이 상한을 넘지 않아야 한다.
export function validateSmsTemplate(label: string, template: string, enabled: boolean): string | null {
  if (!enabled) return null;

  const trimmed = template.trim();
  if (!trimmed) {
    return `'${label}' 문구를 입력해주세요.`;
  }
  if (!trimmed.includes('{예약시각}')) {
    return `'${label}' 문구에는 {예약시각} 변수가 포함되어야 해요.`;
  }
  if (trimmed.length > SMS_TEMPLATE_MAX_LENGTH) {
    return `'${label}' 문구가 너무 길어요. ${SMS_TEMPLATE_MAX_LENGTH}자 이내로 줄여주세요.`;
  }
  return null;
}
