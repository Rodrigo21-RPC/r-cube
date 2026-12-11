import type { CardBrand } from "./gateway";
/** Tipos de respuesta de la API (contracts/api.md), compartidos por el Worker y la web. */
import type { CouponErrorCode } from "./coupon";
import type { OrderStatus, DeliveryMethod } from "./order-status";
import type { DeviceType, RepairStatus } from "./repair";

export type Availability = "in_stock" | "low" | "out";
export type PaymentMethodCode = "card" | "yape_plin" | "transfer" | "whatsapp";
export type SortOption = "relevance" | "price_asc" | "price_desc" | "newest";

export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  brand: string;
  priceCents: number;
  compareAtCents: number | null;
  imageUrl: string;
  imageAlt: string;
  availability: Availability;
  stock: number;
  /** El producto tiene variantes: `priceCents` es el precio «desde» (HU-43). */
  hasVariants: boolean;
  /** Mayor precio entre las variantes activas; null si no hay rango. */
  maxPriceCents: number | null;
}

/** Variante activa de un producto (HU-43, HU-44). */
export interface VariantDto {
  id: string;
  sku: string;
  label: string;
  color: string;
  storage: string;
  ram: string;
  priceCents: number;
  stock: number;
  availability: Availability;
  imageUrl: string | null;
  /** Locales con unidades (HU-88). */
  storesAvailable: number;
}

export interface ProductDetail extends ProductCard {
  variants: VariantDto[];
  /** Locales activos con unidades de este producto o de alguna variante (HU-88). */
  storesAvailable: number;
  /** Frase corta y llamativa (HU-56); cadena vacía si no tiene. */
  tagline: string;
  /** De 0 a 5 destacados breves en texto plano (HU-56). */
  highlights: string[];
  description: string;
  category: { name: string; slug: string };
  specs: { label: string; value: string }[];
  images: { url: string; alt: string }[];
}

export interface CatalogPage {
  items: ProductCard[];
  total: number;
  page: number;
  pageSize: number;
  query?: string;
}

export interface Facets {
  categories: { slug: string; name: string; count: number }[];
  brands: { slug: string; name: string; count: number }[];
  price: { minCents: number; maxCents: number };
}

export interface HomeData {
  categories: { slug: string; name: string; imageUrl: string }[];
  offers: ProductCard[];
  bestSellers: ProductCard[];
  newest: ProductCard[];
}

export interface Totals {
  subtotalCents: number;
  shippingCents?: number;
  discountCents?: number;
  taxableBaseCents: number;
  igvCents: number;
  totalCents: number;
}

export interface CartLine {
  productId: string;
  variantId: string | null;
  variantLabel: string | null;
  sku: string | null;
  slug: string;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  maxQuantity: number;
  lineTotalCents: number;
  available: boolean;
}

export interface CartWarning {
  productId: string;
  variantId?: string | null;
  type: "price_changed" | "stock_reduced" | "unavailable" | "choose_variant" | "coupon";
  message: string;
}

/** Cupón aplicado a la cotización (HU-49). */
export interface CouponApplied {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  discountCents: number;
}

export interface CartQuote {
  lines: CartLine[];
  warnings: CartWarning[];
  totals: Totals;
  coupon: CouponApplied | null;
  couponError: { code: CouponErrorCode; message: string } | null;
}

export interface CheckoutOptions {
  zones: { id: string; name: string; costCents: number }[];
  methods: PaymentMethodCode[];
  pickupAddress: string;
  /** Locales que tienen todo el carrito (HU-88). */
  pickupStores: { id: string; name: string; address: string; district: string; hours: string }[];
  yape: { number: string; qrUrl: string };
  plin: { number: string };
  bank: { name: string; holder: string; account: string; cci: string };
  whatsappNumber: string;
  address: { name: string; phone: string; address: string; district: string; reference: string };
  /** Direcciones guardadas, la predeterminada primero (HU-48). */
  addresses: Address[];
}

export interface OrderEventDto {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actor: "cliente" | "administrador" | "sistema";
  reason: string | null;
  createdAt: string;
}

export interface OrderSummary {
  number: string;
  createdAt: string;
  totalCents: number;
  status: OrderStatus;
}

export interface OrderDetail extends OrderSummary {
  deliveryMethod: DeliveryMethod;
  zoneName: string | null;
  shipping: { name: string; phone: string; address: string; district: string; reference: string } | null;
  pickupAddress: string | null;
  items: {
    productId: string;
    name: string;
    variantLabel: string | null;
    sku: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
    imageUrl: string | null;
  }[];
  couponCode: string | null;
  totals: Required<Totals>;
  payment: {
    method: PaymentMethodCode;
    status: string;
    cardLast4: string | null;
    operationCode: string | null;
    cardBrand: CardBrand | null;
    installments: number | null;
    operationNumber: string | null;
    paidAt: string | null;
  };
  events: OrderEventDto[];
  canCancel: boolean;
}

/** Comprobante imprimible de un pedido (HU-52). */
export interface Receipt extends OrderDetail {
  store: { name: string; whatsappNumber: string; pickupAddress: string };
  customer: { name: string; email: string; phone: string };
}

/** Reseña visible de un producto; el autor se muestra abreviado (HU-46). */
export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  authorName: string;
  createdAt: string;
}

export interface ReviewsPage {
  average: number | null;
  count: number;
  items: Review[];
  page: number;
  pageSize: number;
  total: number;
  /** Reseña propia, incluso si está oculta; solo con sesión. */
  mine?: (Review & { hidden: boolean }) | null;
  canReview?: boolean;
  reviewBlockedReason?: string;
}

/** Dirección guardada de un cliente (HU-48). */
export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line: string;
  district: string;
  reference: string;
  isDefault: boolean;
}

/** Aviso dentro de la app sobre un pedido (HU-53). */
export interface Notification {
  id: string;
  /** Un aviso es de un pedido o de una reparación, nunca de ambos (HU-53, HU-69). */
  orderNumber: string | null;
  repairCode: string | null;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsSummary {
  unread: number;
  latest: Notification[];
}

export interface FavoriteItem {
  product: ProductCard;
  available: boolean;
}

export interface Me {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "cliente" | "tecnico" | "cajero" | "administrador";
  address: { line: string; district: string; reference: string };
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string>; [k: string]: unknown };
}

export const PAYMENT_LABEL: Record<PaymentMethodCode, string> = {
  card: "Tarjeta",
  yape_plin: "Yape o Plin",
  transfer: "Transferencia bancaria",
  whatsapp: "Coordinación por WhatsApp",
};

/** Créditos de las fotos de la tienda (HU-58, feature 004). */
export interface PhotoCredits {
  external: { productName: string; productSlug: string; imageUrl: string; alt: string; author: string; license: string; licenseUrl: string | null; sourceUrl: string }[];
  project: { productName: string; productSlug: string }[];
}

/** Contacto público de la tienda para los botones de WhatsApp (HU-59, feature 004). */
export interface StoreContact {
  name: string;
  whatsappNumber: string;
}

// ---------------------------------------------------------------- Servicio técnico (005)

export interface StoreOption {
  id: string;
  name: string;
  address: string;
  district: string;
  hours: string;
  phone: string;
}

export interface RepairOptions {
  stores: StoreOption[];
  diagnosisFeeCents: number;
}

export interface RepairSummary {
  code: string;
  device: string;
  status: RepairStatus;
  createdAt: string;
}

export interface RepairEventDto {
  status: RepairStatus;
  at: string;
  /** Nombre de quien hizo el cambio; sin sesión solo «Cliente» o «Taller» (FR-005). */
  author: string;
  note: string | null;
}

export interface RepairQuoteDto {
  diagnosis: string;
  parts: { name: string; unitPriceCents: number; quantity: number; lineTotalCents: number }[];
  partsCents: number;
  laborCents: number;
  totalCents: number;
  diagnosisFeeCents: number;
  estimatedDays: number | null;
}

/** Lo que ve quien consulta sin sesión: sin datos personales (HU-62, FR-005). */
export interface PublicRepair {
  code: string;
  deviceType: DeviceType;
  brand: string;
  model: string;
  status: RepairStatus;
  createdAt: string;
  store: StoreOption;
  timeline: RepairEventDto[];
  quote: RepairQuoteDto | null;
  approved: boolean | null;
  amountDueCents: number;
  paid: boolean;
  warrantyUntil: string | null;
}

/** Detalle para el dueño (HU-63, HU-67, HU-68). */
export interface RepairDetail extends PublicRepair {
  issue: string;
  accessories: string;
  payment: {
    method: "card" | "local";
    amountCents: number;
    cardLast4: string | null;
    paidAt: string;
    cardBrand: CardBrand | null;
    installments: number | null;
    operationNumber: string | null;
  } | null;
  deliveredAt: string | null;
}

/** Detalle para el taller, con los datos para contactar al dueño (HU-66). */
export interface WorkshopRepair extends RepairDetail {
  customer: { name: string; email: string; phone: string; dni: string };
  technician: { id: string; name: string } | null;
}

export interface WorkshopRepairRow {
  code: string;
  device: string;
  status: RepairStatus;
  store: string;
  customer: string;
  technician: string | null;
  createdAt: string;
}

export interface WorkshopPage {
  items: WorkshopRepairRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface WorkshopOptions {
  stores: { id: string; name: string }[];
  technicians: { id: string; name: string }[];
  parts: { id: string; name: string; priceCents: number; stock: number }[];
  diagnosisFeeCents: number;
}
