export type StaffStatus = 'invited' | 'active' | 'revoked';

export interface StaffStatusOption {
  value: StaffStatus;
  label: string;
}

export const STAFF_STATUS_OPTIONS: StaffStatusOption[] = [
  { value: 'invited', label: '초대중' },
  { value: 'active', label: '활동중' },
  { value: 'revoked', label: '해제됨' },
];

export interface Staff {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  status: StaffStatus;
  invite_code: string;
  invited_at: string;
  accepted_at: string | null;
}

export interface StaffInviteFormInput {
  name: string;
  phone: string;
}

export interface StaffInviteAcceptResult {
  staff_id: string;
  shop_id: string;
  shop_name: string;
  staff_name: string;
}
