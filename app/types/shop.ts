export const SHOP_CATEGORIES = ['골프레슨', '피부관리', '눈썹스튜디오', '기타'] as const;

export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

export type ShopInsert = {
  owner_id: string;
  name: string;
  category: ShopCategory;
  phone: string | null;
  address: string | null;
  description: string | null;
};

export type Shop = ShopInsert & {
  id: string;
  created_at: string;
  updated_at: string;
};
