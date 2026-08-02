export type ShopCategory = 'golf_lesson' | 'skin_care' | 'eyebrow_studio' | 'etc';

export interface ShopCategoryOption {
  value: ShopCategory;
  label: string;
}

export const SHOP_CATEGORY_OPTIONS: ShopCategoryOption[] = [
  { value: 'golf_lesson', label: '골프레슨' },
  { value: 'skin_care', label: '피부관리' },
  { value: 'eyebrow_studio', label: '눈썹스튜디오' },
  { value: 'etc', label: '기타' },
];

export interface ShopOnboardingInput {
  name: string;
  category: ShopCategory;
  phone: string;
  address: string;
  description: string;
  agreedToPrivacy: boolean;
}

export interface Shop {
  id: string;
  name: string;
  category: ShopCategory;
  phone?: string | null;
  address?: string | null;
  description?: string | null;
}
