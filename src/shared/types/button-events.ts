export type ButtonScope = 'General' | 'Loaylty';
export type ButtonName = string;
export interface ButtonClickedParams { buttonName: ButtonName; buttonScope: ButtonScope; [key: string]: unknown }
export type BannerName = 'Buy Premium' | 'Get started';
export interface BannerClickedParams { bannerName: BannerName; [key: string]: unknown }
