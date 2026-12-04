export interface LinkItem {
  id: string;
  platform: string;
  url: string;
  icon: string;
  order: number;
  isActive: boolean;
}

export interface Profile {
  vendorName: string;
  handle: string;
  avatarUrl: string;
  bio: string;
  links: LinkItem[];
}
