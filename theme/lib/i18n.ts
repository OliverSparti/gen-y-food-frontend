// gen-y-food storefront UI strings — Thai source + English translation.
//
// The theme's CONTENT is translated per page via `generated_pages.translations`
// (the resolver serves the merged layout), but the hardcoded UI CHROME — cart
// drawer, checkout, modals, PDP buy-box, aria labels — lives in React and used
// to render Thai regardless of the active language. `useFnbT()` keys those
// strings off `langCode` from PageContext so `/en` pages render English.
//
// Any non-Thai language falls back to English (the best translation we ship);
// Thai (or no language / default) keeps the original copy.
import { usePageContext } from '@sparti/site-engine/features/cms/themes/master/PageContext';
import { genYServedProvinces } from '@sparti/site-engine/features/shop/shipping-methods/model/genYShippingRoutes';
import { TH_ADMIN1 } from '@sparti/site-engine/features/shop/shipping-methods/model/thAdmin1';

const TH = {
  // Cart (drawer + page)
  'cart.yourCart': 'ตะกร้าของคุณ',
  'cart.close': 'ปิด',
  'cart.closeCart': 'ปิดตะกร้า',
  'cart.empty': 'ตะกร้าของคุณว่างอยู่',
  'cart.emptyShort': 'ตะกร้าว่างอยู่',
  'cart.emptyDash': 'ตะกร้าว่าง —',
  'cart.shopNow': 'เลือกซื้อสินค้า',
  'cart.buyMore': 'ซื้อเพิ่มอีก',
  'cart.getFreeShip': 'รับส่งฟรี',
  'cart.freeShipUnlocked': '🎉 คุณได้รับสิทธิ์ส่งฟรีแล้ว!',
  'cart.freeShipUnlockedShort': '🎉 ได้รับส่งฟรีแล้ว!',
  'cart.decrease': 'ลด',
  'cart.increase': 'เพิ่ม',
  'cart.remove': 'ลบ',
  'cart.subtotal': 'ยอดรวม',
  'cart.itemsSubtotal': 'ยอดสินค้า',
  'cart.shipping': 'ค่าจัดส่ง',
  'cart.calculatedNext': 'คำนวณขั้นต่อไป',
  'cart.free': 'ฟรี',
  'cart.checkout': 'ชำระเงิน',
  'cart.viewCart': 'ดูตะกร้า',
  'cart.orderSummary': 'สรุปคำสั่งซื้อ',
  'cart.proceedCheckout': 'ดำเนินการชำระเงิน',

  // Checkout
  'checkout.title': 'ชำระเงิน',
  'checkout.contact': 'ข้อมูลติดต่อ',
  'checkout.email': 'อีเมล',
  'checkout.emailHint': '(สำหรับใบเสร็จ)',
  'checkout.phone': 'เบอร์โทร',
  'checkout.shippingPhone': 'เบอร์โทรผู้รับ',
  'checkout.phoneHint': '(จำเป็นสำหรับการจัดส่ง)',
  'checkout.errPhoneRequired': 'กรุณากรอกเบอร์โทรศัพท์สำหรับการจัดส่ง',
  'checkout.shippingAddress': 'ที่อยู่จัดส่ง',
  'checkout.firstName': 'ชื่อ',
  'checkout.firstNamePlaceholder': 'ชื่อจริง',
  'checkout.lastName': 'นามสกุล',
  'checkout.address': 'ที่อยู่',
  'checkout.addressPlaceholder': 'บ้านเลขที่ ถนน ซอย',
  'checkout.province': 'จังหวัด',
  'checkout.searchProvince': 'ค้นหาจังหวัด…',
  'checkout.noProvinceMatch': 'ไม่พบจังหวัดที่ตรงกัน',
  'checkout.clearProvinceSearch': 'ล้างคำค้น',
  'checkout.postal': 'รหัสไปรษณีย์',
  'checkout.deliverySlot': 'รอบจัดส่ง',
  'checkout.shippingMethod': 'ค่าจัดส่ง',
  'checkout.loadingShipping': 'กำลังคำนวณค่าจัดส่ง…',
  'checkout.noShippingOptions': 'ยังไม่มีวิธีจัดส่ง — เพิ่มได้ที่ตั้งค่าร้านค้า → วิธีจัดส่ง',
  'checkout.needProvinceForShip': 'เลือกจังหวัดด้านบนเพื่อคำนวณค่าจัดส่ง',
  'checkout.zoneGreaterBangkok': 'โซนกรุงเทพฯ และปริมณฑล',
  'checkout.zoneUpcountry': 'โซนต่างจังหวัด',
  'checkout.zoneOther': 'โซนพื้นที่อื่น',
  'checkout.errPickShipping': 'กรุณาเลือกวิธีจัดส่ง',
  'checkout.slotTitle': 'รอบกรุงเทพฯ กลุ่ม A · จันทร์ & พฤหัสฯ',
  'checkout.slotDesc': 'ส่งภายในวันที่เลือก ติดตามพัสดุเรียลไทม์',
  'checkout.orderViaLine': 'สั่งซื้อผ่าน LINE',
  'checkout.lineExplainer':
    'กดยืนยัน — ระบบบันทึกออเดอร์ให้อัตโนมัติ จากนั้นเปิด LINE พร้อมรายละเอียดสินค้าในคลิปบอร์ด เพื่อยืนยันการชำระเงินและรอบจัดส่ง',
  'checkout.totalDue': 'ยอดชำระ',
  'checkout.submitting': 'กำลังดำเนินการ…',
  'checkout.badgeSsl': 'เข้ารหัส SSL',
  'checkout.badgeRefund': 'คืนเงินได้',
  'checkout.placeOrder': 'ยืนยันการสั่งซื้อ',
  'checkout.promptPayHint': 'กด “ยืนยันการสั่งซื้อ” เพื่อสร้าง QR PromptPay สำหรับชำระเงิน',
  'checkout.errStoreNotFound': 'ไม่พบร้านค้า',
  'checkout.errFillLineFields': 'กรุณากรอกชื่อ เบอร์โทร ที่อยู่ และรหัสไปรษณีย์ให้ครบถ้วน',
  'checkout.errFillPayFields': 'กรุณากรอกอีเมล เบอร์โทร ชื่อ ที่อยู่ และรหัสไปรษณีย์ให้ครบถ้วน',
  'checkout.errSaveOrder': 'ไม่สามารถบันทึกคำสั่งซื้อได้ กรุณาลองใหม่',
  'checkout.errPayment': 'เกิดข้อผิดพลาดในการชำระเงิน',
  'checkout.errPaymentStart': 'ไม่สามารถเริ่มการชำระเงินได้ กรุณาลองใหม่',
  'checkout.errGeneric': 'เกิดข้อผิดพลาด',

  // Order confirmed
  'confirmed.thanks': 'ขอบคุณสำหรับคำสั่งซื้อ!',
  'confirmed.body':
    'เราได้รับคำสั่งซื้อของคุณแล้ว และส่งอีเมลยืนยันพร้อมรายละเอียดให้เรียบร้อย จะแจ้งเตือนทุกขั้นตอนการจัดส่งผ่าน LINE',
  'confirmed.orderNo': 'เลขคำสั่งซื้อ',
  'confirmed.continue': 'เลือกซื้อต่อ',

  // Product detail / quick view
  'pdp.options': 'ตัวเลือก',
  'pdp.size': 'ขนาด',
  'pdp.variantN': 'แบบที่',
  'pdp.addToCart': 'เพิ่มลงตะกร้า',
  'pdp.soldOut': 'สินค้าหมด',
  'pdp.viewAll': 'ดูสินค้าทั้งหมด',
  'pdp.backToStore': '← กลับไปที่ร้านค้า',
  'pdp.fullDetails': 'ดูรายละเอียดเต็ม',
  'pdp.imageN': 'รูปที่',
  'pdp.product': 'สินค้า',
  'pdp.freshPick': 'ของสดคัดพิเศษ',
  'pdp.save': 'ประหยัด',
  'pdp.trustShipping': 'ส่งฟรีเมื่อสั่งครบ ฿1,000 · ทั่วไทย 20+ จังหวัด',
  'pdp.trustCold': 'เก็บความเย็นตลอดการขนส่ง คงความสด',
  'pdp.trustLine': 'แจ้งเตือนทุกขั้นตอนผ่าน LINE',
  'pdp.accDetailsTitle': 'รายละเอียดสินค้า',
  'pdp.accStorageTitle': 'วิธีเก็บรักษา',
  'pdp.accStorageBody': 'เก็บช่องแช่แข็ง −18°C ได้ 30 วัน · ละลายในช่องเย็น 6–8 ชม. ก่อนรับประทาน',
  'pdp.accShippingTitle': 'การจัดส่ง',
  'pdp.accShippingBody': 'จัดส่งแบบควบคุมความเย็นตามรอบประจำสัปดาห์ ส่งฟรีเมื่อสั่งครบ ฿1,000',

  // Search overlay
  'search.close': 'ปิดการค้นหา',
  'search.title': 'ค้นหาสินค้า',
  'search.placeholder': 'ค้นหาสินค้า…',
  'search.hint': 'พิมพ์เพื่อค้นหาสินค้าในร้าน',
  'search.noResultPrefix': 'ไม่พบสินค้าที่ตรงกับ',
  'search.tryAgain': 'ลองคำค้นอื่น หรือดูสินค้าทั้งหมด',
  'search.results': 'รายการ',

  // Quick view
  'quickview.title': 'ดูสินค้าแบบรวดเร็ว',

  // Newsletter modal
  'newsletter.aria': 'รับส่วนลด',
  'newsletter.doneTitle': 'สมัครเรียบร้อย!',
  'newsletter.doneBody': 'โค้ดส่วนลด 10% ส่งไปที่อีเมลของคุณแล้ว ใช้ได้กับออเดอร์แรก',
  'newsletter.eyebrow': 'สมาชิกใหม่',
  'newsletter.title': 'รับส่วนลด 10% สำหรับออเดอร์แรก',
  'newsletter.body': 'สมัครรับข่าวสารของสด โปรโมชัน และเมนูใหม่ก่อนใคร',
  'newsletter.emailPlaceholder': 'อีเมลของคุณ',
  'newsletter.email': 'อีเมล',
  'newsletter.cta': 'รับโค้ดส่วนลด',

  // Product grid
  'grid.quickView': 'ดูแบบรวดเร็ว',
  'grid.quickViewOf': 'ดูสินค้าแบบรวดเร็ว',
  'grid.viewItem': 'ดู',
  'grid.category': 'หมวดหมู่',
  'grid.viewAll': 'ดูทั้งหมด',
  'grid.empty': 'ยังไม่มีสินค้า — เพิ่มได้ที่ Shop → Products หรือกรอกสินค้าแนะนำในส่วนนี้',
  'price.wholesale': 'ขายส่ง',
  'price.retail': 'ขายปลีก',

  // Blog
  'blog.eyebrow': 'บทความ',
  'blog.title': 'บทความและสูตรอาหาร',
  'blog.empty': 'ยังไม่มีบทความ — สร้างโพสต์แรกใน Editorial',
  'blog.readMore': 'อ่านต่อ',
  'blog.placeholderTitle': 'ชื่อบทความ',
  'blog.placeholderBody': 'เนื้อหาบทความจะแสดงที่นี่',

  // Collection page
  'collection.home': 'หน้าแรก',
  'collection.store': 'ร้านค้า',
  'collection.items': 'รายการ',
  'collection.byCategory': 'เลือกตามหมวดหมู่',
  'collection.emptyTitle': 'ยังไม่มีสินค้าในหมวดนี้',
  'collection.emptyBody': 'ลองเลือกหมวดหมู่อื่น หรือดูสินค้าทั้งหมดในร้านค้า',

  // Shop browser (category rail + product grid + mobile category sheet)
  'shop.categories': 'หมวดหมู่',
  'shop.allProducts': 'สินค้าทั้งหมด',
  'shop.browse': 'เลือกหมวดหมู่',
  'shop.chooseCategory': 'เลือกหมวดหมู่สินค้า',
  'shop.itemsSuffix': 'รายการ',
  'shop.closeCategories': 'ปิดหมวดหมู่',
  'shop.emptyTitle': 'ยังไม่มีสินค้าในหมวดนี้',
  'shop.emptyBody': 'ลองเลือกหมวดหมู่อื่น หรือดูสินค้าทั้งหมด',
  'shop.loadingMore': 'กำลังโหลดสินค้าเพิ่ม…',
  'shop.endOfList': 'แสดงครบทุกรายการแล้ว',
  'shop.sortLabel': 'เรียงตาม',
  'shop.sortFeatured': 'แนะนำ',
  'shop.sortNewest': 'ใหม่ล่าสุด',
  'shop.sortPriceAsc': 'ราคา: ต่ำ → สูง',
  'shop.sortPriceDesc': 'ราคา: สูง → ต่ำ',
  'shop.sortNameAsc': 'ชื่อ: ก → ฮ',
  'shop.searchPlaceholder': 'ค้นหาสินค้า…',
  'shop.searchLabel': 'ค้นหาสินค้า',
  'shop.clearSearch': 'ล้างการค้นหา',
  'shop.noResults': 'ไม่พบสินค้าที่ตรงกับการค้นหา',
  'shop.noResultsBody': 'ลองใช้คำค้นอื่น หรือดูสินค้าทั้งหมด',

  // Delivery schedule / routes page
  'delivery.all': 'ทั้งหมด',
  'delivery.showAllRoutes': 'แสดงทุกเส้นทาง',
  'delivery.overview': 'ภาพรวม',
  'delivery.rounds': 'รอบ',
  'delivery.routes': 'เส้นทาง',
  'delivery.mapLink': 'แผนที่',
  'delivery.viewOnMap': 'ดูบนแผนที่',
  'delivery.viewFull': 'ดูรอบจัดส่งเต็ม',
  'delivery.mapAria': 'แผนที่พื้นที่จัดส่งของ Gen Y Food ทั่วประเทศไทย',
  'delivery.mapFailTitle': 'แผนที่โหลดไม่สำเร็จ',
  'delivery.mapFailBody': 'เลือกเส้นทางด้านล่าง แล้วดูรอบจัดส่งเต็มได้เลย',
  'delivery.filterAria': 'กรองตามวันจัดส่ง',
  'delivery.close': 'ปิด',
  'delivery.prev': 'ก่อนหน้า',
  'delivery.next': 'ถัดไป',
  'delivery.round': 'รอบจัดส่ง',

  // LINE sticky contact
  'line.contactAria': 'ติดต่อเราผ่าน LINE',
} as const;

export type FnbStrKey = keyof typeof TH;

const EN: Record<FnbStrKey, string> = {
  'cart.yourCart': 'Your cart',
  'cart.close': 'Close',
  'cart.closeCart': 'Close cart',
  'cart.empty': 'Your cart is empty',
  'cart.emptyShort': 'Your cart is empty',
  'cart.emptyDash': 'Cart is empty —',
  'cart.shopNow': 'Shop now',
  'cart.buyMore': 'Add',
  'cart.getFreeShip': 'more for free shipping',
  'cart.freeShipUnlocked': '🎉 You unlocked free shipping!',
  'cart.freeShipUnlockedShort': '🎉 Free shipping unlocked!',
  'cart.decrease': 'Decrease',
  'cart.increase': 'Increase',
  'cart.remove': 'Remove',
  'cart.subtotal': 'Subtotal',
  'cart.itemsSubtotal': 'Items subtotal',
  'cart.shipping': 'Shipping',
  'cart.calculatedNext': 'Calculated at next step',
  'cart.free': 'Free',
  'cart.checkout': 'Checkout',
  'cart.viewCart': 'View cart',
  'cart.orderSummary': 'Order summary',
  'cart.proceedCheckout': 'Proceed to checkout',

  'checkout.title': 'Checkout',
  'checkout.contact': 'Contact information',
  'checkout.email': 'Email',
  'checkout.emailHint': '(for your receipt)',
  'checkout.phone': 'Phone',
  'checkout.shippingPhone': 'Recipient phone',
  'checkout.phoneHint': '(required for shipping)',
  'checkout.errPhoneRequired': 'Please enter a phone number for shipping',
  'checkout.shippingAddress': 'Shipping address',
  'checkout.firstName': 'First name',
  'checkout.firstNamePlaceholder': 'First name',
  'checkout.lastName': 'Last name',
  'checkout.address': 'Address',
  'checkout.addressPlaceholder': 'House no., street, soi',
  'checkout.province': 'Province',
  'checkout.searchProvince': 'Search province…',
  'checkout.noProvinceMatch': 'No matching province',
  'checkout.clearProvinceSearch': 'Clear search',
  'checkout.postal': 'Postal code',
  'checkout.deliverySlot': 'Delivery slot',
  'checkout.shippingMethod': 'Shipping',
  'checkout.loadingShipping': 'Calculating shipping…',
  'checkout.noShippingOptions': 'No shipping methods yet — add one in Shop → Shipping methods',
  'checkout.needProvinceForShip': 'Choose a province above to calculate shipping',
  'checkout.zoneGreaterBangkok': 'Greater Bangkok',
  'checkout.zoneUpcountry': 'Rest of Thailand',
  'checkout.zoneOther': 'Other areas',
  'checkout.errPickShipping': 'Please choose a shipping method',
  'checkout.slotTitle': 'Bangkok route A · Mon & Thu',
  'checkout.slotDesc': 'Delivered on your chosen day · real-time tracking',
  'checkout.orderViaLine': 'Order via LINE',
  'checkout.lineExplainer':
    'Confirm your order — it is saved automatically, then LINE opens with your order details copied to the clipboard so you can confirm payment and the delivery slot.',
  'checkout.totalDue': 'Total',
  'checkout.submitting': 'Processing…',
  'checkout.badgeSsl': 'SSL encrypted',
  'checkout.badgeRefund': 'Refundable',
  'checkout.placeOrder': 'Place order',
  'checkout.promptPayHint': 'Press “Place order” to generate a PromptPay QR for payment',
  'checkout.errStoreNotFound': 'Store not found',
  'checkout.errFillLineFields': 'Please fill in your name, phone, address and postal code',
  'checkout.errFillPayFields': 'Please fill in your email, phone, name, address and postal code',
  'checkout.errSaveOrder': 'Could not save your order. Please try again',
  'checkout.errPayment': 'Payment failed. Please try again',
  'checkout.errPaymentStart': 'Could not start the payment. Please try again',
  'checkout.errGeneric': 'Something went wrong',

  'confirmed.thanks': 'Thank you for your order!',
  'confirmed.body':
    'We have received your order and sent a confirmation email with the details. We will keep you posted on every delivery step via LINE.',
  'confirmed.orderNo': 'Order number',
  'confirmed.continue': 'Continue shopping',

  'pdp.options': 'Options',
  'pdp.size': 'Size',
  'pdp.variantN': 'Option',
  'pdp.addToCart': 'Add to cart',
  'pdp.soldOut': 'Sold out',
  'pdp.viewAll': 'View all products',
  'pdp.backToStore': '← Back to store',
  'pdp.fullDetails': 'View full details',
  'pdp.imageN': 'Image',
  'pdp.product': 'Product',
  'pdp.freshPick': 'Fresh picks',
  'pdp.save': 'Save',
  'pdp.trustShipping': 'Free shipping over ฿1,000 · 20+ provinces across Thailand',
  'pdp.trustCold': 'Cold-chain shipping keeps everything fresh',
  'pdp.trustLine': 'Updates at every step via LINE',
  'pdp.accDetailsTitle': 'Product details',
  'pdp.accStorageTitle': 'Storage',
  'pdp.accStorageBody': 'Keeps 30 days at −18°C · thaw 6–8 h in the fridge before serving',
  'pdp.accShippingTitle': 'Shipping',
  'pdp.accShippingBody': 'Cold-chain delivery on weekly routes · free shipping over ฿1,000',

  'search.close': 'Close search',
  'search.title': 'Search products',
  'search.placeholder': 'Search products…',
  'search.hint': 'Type to search the store',
  'search.noResultPrefix': 'No products match',
  'search.tryAgain': 'Try another keyword, or browse all products',
  'search.results': 'results',

  'quickview.title': 'Quick view',

  'newsletter.aria': 'Get a discount',
  'newsletter.doneTitle': 'You are in!',
  'newsletter.doneBody': 'Your 10% discount code is on its way to your email. Valid on your first order.',
  'newsletter.eyebrow': 'New members',
  'newsletter.title': 'Get 10% off your first order',
  'newsletter.body': 'Fresh arrivals, promotions and new menus — before anyone else.',
  'newsletter.emailPlaceholder': 'Your email',
  'newsletter.email': 'Email',
  'newsletter.cta': 'Get my discount code',

  'grid.quickView': 'Quick view',
  'grid.quickViewOf': 'Quick view',
  'grid.viewItem': 'View',
  'grid.category': 'Category',
  'grid.viewAll': 'View all',
  'grid.empty': 'No products yet — add them under Shop → Products, or fill in featured items in this section',
  'price.wholesale': 'Wholesale',
  'price.retail': 'Retail',

  'blog.eyebrow': 'Blog',
  'blog.title': 'Articles & recipes',
  'blog.empty': 'No posts yet — create your first post in Editorial',
  'blog.readMore': 'Read more',
  'blog.placeholderTitle': 'Post title',
  'blog.placeholderBody': 'The post content will appear here',

  'collection.home': 'Home',
  'collection.store': 'Store',
  'collection.items': 'items',
  'collection.byCategory': 'Shop by category',
  'collection.emptyTitle': 'No products in this category yet',
  'collection.emptyBody': 'Try another category, or browse all products in the store',

  'shop.categories': 'Categories',
  'shop.allProducts': 'All products',
  'shop.browse': 'Browse categories',
  'shop.chooseCategory': 'Choose a category',
  'shop.itemsSuffix': 'items',
  'shop.closeCategories': 'Close categories',
  'shop.emptyTitle': 'No products in this category yet',
  'shop.emptyBody': 'Try another category, or browse all products',
  'shop.loadingMore': 'Loading more products…',
  'shop.endOfList': "You've reached the end",
  'shop.sortLabel': 'Sort by',
  'shop.sortFeatured': 'Featured',
  'shop.sortNewest': 'Newest',
  'shop.sortPriceAsc': 'Price: low to high',
  'shop.sortPriceDesc': 'Price: high to low',
  'shop.sortNameAsc': 'Name: A to Z',
  'shop.searchPlaceholder': 'Search products…',
  'shop.searchLabel': 'Search products',
  'shop.clearSearch': 'Clear search',
  'shop.noResults': 'No products match your search',
  'shop.noResultsBody': 'Try a different keyword, or browse all products',

  'delivery.all': 'All',
  'delivery.showAllRoutes': 'Show all routes',
  'delivery.overview': 'Overview',
  'delivery.rounds': 'rounds',
  'delivery.routes': 'routes',
  'delivery.mapLink': 'Map',
  'delivery.viewOnMap': 'View on map',
  'delivery.viewFull': 'View full schedule',
  'delivery.mapAria': 'Gen Y Food delivery coverage map across Thailand',
  'delivery.mapFailTitle': 'Map failed to load',
  'delivery.mapFailBody': 'Pick a route below to see the full delivery schedule',
  'delivery.filterAria': 'Filter by delivery day',
  'delivery.close': 'Close',
  'delivery.prev': 'Previous',
  'delivery.next': 'Next',
  'delivery.round': 'Delivery route',

  'line.contactAria': 'Contact us on LINE',
};

/** Checkout จังหวัด list = Gen Y served provinces (not Chiang Mai / Phuket). */
export const FNB_PROVINCES_TH = genYServedProvinces();
export const FNB_PROVINCES_EN = FNB_PROVINCES_TH.map(
  (p) => TH_ADMIN1.find((row) => row.value === p)?.aliases[0] ?? p,
);

export function isFnbEnglish(langCode: string | null | undefined): boolean {
  return !!langCode && langCode.toLowerCase() !== 'th';
}

export function fnbT(langCode: string | null | undefined): (key: FnbStrKey) => string {
  const en = isFnbEnglish(langCode);
  return (key) => (en ? EN[key] : TH[key]);
}

export function useFnbT(): (key: FnbStrKey) => string {
  const { langCode } = usePageContext();
  return fnbT(langCode);
}

export function useFnbProvinces(): string[] {
  const { langCode } = usePageContext();
  return isFnbEnglish(langCode) ? FNB_PROVINCES_EN : FNB_PROVINCES_TH;
}
