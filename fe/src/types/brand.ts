export type BrandPublicView = {
  id: string;
  name: string;
  vendorId: string;
  domain: string;
  logoUrl: string;
  faviconUrl: string;
};

export type VendorBrandSettings = Pick<BrandPublicView, 'id' | 'name'> & {
  domain: string | null;
  logoUrl: string | null;
};
