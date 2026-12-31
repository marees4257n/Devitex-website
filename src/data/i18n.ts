import type { LanguageCode } from '../types';

export interface Translations {
  navHome: string;
  navShop: string;
  navCategories: string;
  navOrders: string;
  navWishlist: string;
  navAdmin: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  heroSecondaryCta: string;
  searchPlaceholder: string;
  allCategories: string;
  addToCart: string;
  outOfStock: string;
  inStock: string;
  lowStock: string;
  cartTitle: string;
  emptyCart: string;
  applyCoupon: string;
  checkout: string;
  subtotal: string;
  discount: string;
  delivery: string;
  total: string;
  free: string;
  signInGoogle: string;
  signOut: string;
  liveChat: string;
  orderTracking: string;
  deliveryOptions: string;
  paymentMethod: string;
  placeOrder: string;
  storyTitle: string;
  storyBody: string;
  enableNotifications: string;
  reviews: string;
  writeReview: string;
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    navHome: 'Home',
    navShop: 'Catalog',
    navCategories: 'Collections',
    navOrders: 'Orders',
    navWishlist: 'Wishlist',
    navAdmin: 'Admin',
    heroTitle: 'Heritage weaves, honest store pricing.',
    heroSubtitle:
      'Shop DEVITEX silk sarees, everyday cotton & poonam drapes, designer blouses, western tops, lehengas, and family essentials directly from our barcode catalog.',
    heroCta: 'Explore Catalog',
    heroSecondaryCta: 'Our Details',
    searchPlaceholder: 'Search saree, barcode (e.g. 5236), or fabric…',
    allCategories: 'All',
    addToCart: 'Add to Bag',
    outOfStock: 'Out of Stock',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    cartTitle: 'Shopping Bag',
    emptyCart: 'Your bag is empty.',
    applyCoupon: 'Apply',
    checkout: 'Proceed to Checkout',
    subtotal: 'Subtotal',
    discount: 'Discount',
    delivery: 'Delivery',
    total: 'Total',
    free: 'Free',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    liveChat: 'Support Chat',
    orderTracking: 'Order Tracking',
    deliveryOptions: 'Delivery Options',
    paymentMethod: 'Payment Method',
    placeOrder: 'Place Order',
    storyTitle: 'Direct from the Devi tex-26 floor ledger',
    storyBody:
      'Every product in our online storefront carries the exact barcode number, live stock count, and sale rate from our showroom price list—no hidden markups, transparent INR billing, and swift dispatch.',
    enableNotifications: 'Enable Order Alerts',
    reviews: 'Customer Reviews',
    writeReview: 'Write a Review',
  },
  ta: {
    navHome: 'முகப்பு',
    navShop: 'பொருட்கள்',
    navCategories: 'வகைகள்',
    navOrders: 'ஆர்டர்கள்',
    navWishlist: 'விருப்பம்',
    navAdmin: 'அட்மின்',
    heroTitle: 'பாரம்பரிய நெசவு, நேரடி கடை விலை.',
    heroSubtitle:
      'DEVITEX பட்டு சேலைகள், காட்டன் & பூனம் சேலைகள், டிசைனர் பிளவுஸ், வெஸ்டர்ன் டாப்ஸ், லெஹங்கா மற்றும் அன்றாட ஆடைகளை எங்கள் பார்கோடு பட்டியலில் இருந்து நேரடியாக வாங்குங்கள்.',
    heroCta: 'பொருட்களைப் பார்க்க',
    heroSecondaryCta: 'எங்கள் விவரம்',
    searchPlaceholder: 'சேலை, பார்கோடு (எ.கா. 5236) தேடுக…',
    allCategories: 'அனைத்தும்',
    addToCart: 'பையில் சேர்',
    outOfStock: 'கையிருப்பு இல்லை',
    inStock: 'கையிருப்பு உள்ளது',
    lowStock: 'குறைந்த இருப்பு',
    cartTitle: 'ஷாப்பிங் பை',
    emptyCart: 'உங்கள் பை காலியாக உள்ளது.',
    applyCoupon: 'பயன்படுத்து',
    checkout: 'ஆர்டர் செய்ய',
    subtotal: 'கூட்டுத்தொகை',
    discount: 'தள்ளுபடி',
    delivery: 'டெலிவரி',
    total: 'மொத்தம்',
    free: 'இலவசம்',
    signInGoogle: 'Google மூலம் உள்நுழைக',
    signOut: 'வெளியேறு',
    liveChat: 'உதவி சாட்',
    orderTracking: 'ஆர்டர் கண்காணிப்பு',
    deliveryOptions: 'டெலிவரி விருப்பங்கள்',
    paymentMethod: 'பணம் செலுத்தும் முறை',
    placeOrder: 'ஆர்டரை உறுதி செய்',
    storyTitle: 'Devi tex-26 நேரடி விலைப்பட்டியல்',
    storyBody:
      'எங்கள் ஆன்லைன் ஸ்டோரில் உள்ள ஒவ்வொரு பொருளுக்கும் நேரடி கடை பார்கோடு, இருப்பு மற்றும் விற்பனை விலையே இடப்பட்டுள்ளது. மறைமுக கட்டணம் இல்லை.',
    enableNotifications: 'ஆர்டர் அறிவிப்புகளை இயக்கு',
    reviews: 'வாடிக்கையாளர் மதிப்புரைகள்',
    writeReview: 'மதிப்புரை எழுதுக',
  },
  hi: {
    navHome: 'होम',
    navShop: 'कैटलॉग',
    navCategories: 'कलेक्शन',
    navOrders: 'ऑर्डर',
    navWishlist: 'विशलिस्ट',
    navAdmin: 'एडमिन',
    heroTitle: 'पारंपरिक बुनाई, सीधी स्टोर कीमत।',
    heroSubtitle:
      'DEVITEX सिल्क साड़ियाँ, कॉटन और पूनम साड़ियाँ, डिज़ाइनर ब्लाउज़, वेस्टर्न टॉप्स, लहंगे और दैनिक परिधान सीधे हमारे बारकोड कैटलॉग से खरीदें।',
    heroCta: 'कैटलॉग देखें',
    heroSecondaryCta: 'हमारा विवरण',
    searchPlaceholder: 'साड़ी, बारकोड (जैसे 5236) खोजें…',
    allCategories: 'सभी',
    addToCart: 'बैग में जोड़ें',
    outOfStock: 'स्टॉक समाप्त',
    inStock: 'उपलब्ध',
    lowStock: 'कम स्टॉक',
    cartTitle: 'शॉपिंग बैग',
    emptyCart: 'आपका बैग खाली है।',
    applyCoupon: 'लागू करें',
    checkout: 'चेकआउट करें',
    subtotal: 'उप-योग',
    discount: 'छूट',
    delivery: 'डिलीवरी',
    total: 'कुल',
    free: 'निःशुल्क',
    signInGoogle: 'Google से साइन इन करें',
    signOut: 'साइन आउट',
    liveChat: 'लाइव सपोर्ट',
    orderTracking: 'ऑर्डर ट्रैकिंग',
    deliveryOptions: 'डिलीवरी विकल्प',
    paymentMethod: 'भुगतान विधि',
    placeOrder: 'ऑर्डर करें',
    storyTitle: 'सीधे Devi tex-26 प्राइस लिस्ट से',
    storyBody:
      'हमारे ऑनलाइन स्टोर के हर उत्पाद पर सटीक बारकोड नंबर, लाइव स्टॉक और बिक्री मूल्य दिया गया है — कोई छिपा शुल्क नहीं।',
    enableNotifications: 'ऑर्डर अलर्ट चालू करें',
    reviews: 'ग्राहक समीक्षाएं',
    writeReview: 'समीक्षा लिखें',
  },
};
