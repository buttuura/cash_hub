import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { renderMatches, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Toaster, toast } from 'sonner';
import { ShoppingCart, FastForward, Cpu, Sparkles, ShoppingBag, HardHat, PenTool, Shirt, HeartPulse, Home, BookOpen, Dumbbell, Gamepad2, Briefcase, Menu, X, Search, Phone, MessageCircle, Users, Store, Crown, ArrowRight } from 'lucide-react';
import ScrollableProductGrid from '../components/ScrollableProductGrid';
import ProductShareButton from '../components/ProductShareButton';
import { OFFICERS } from '../data/officers';
import { resolveImageUrl } from '../lib/utils';
import { API_URL, fetchProducts, readCachedProducts } from '../lib/api';
import { registerRefreshHandler } from '../lib/refreshBus';
import AppBackButton from '../components/AppBackButton';
import CheckoutAccountChoice from '../components/CheckoutAccountChoice';
import { getProductThumbnailUrl, prepareImagesForUpload } from '../utils/productImage';
import { saveProductReturnPosition } from '../lib/productReturnPosition';

const ICON_MAP = {
  'food': ShoppingBag,
  'construction-materials': HardHat,
  'graphic-material': PenTool,
  'electronics': Cpu,
  'clothing': Shirt,
  'health-beauty': HeartPulse,
  'home-garden': Home,
  'books': BookOpen,
  'sports': Dumbbell,
  'toys': Gamepad2,
  'services': Briefcase,
  'default': Sparkles,
};

const PRODUCTS_PER_PAGE = 50;

const DEFAULT_CATEGORIES = [
  {
    id: 'food',
    name: 'Food',
    description: 'Fresh meals, groceries and snacks sold by group members.',
  },
  {
    id: 'construction-materials',
    name: 'Construction Materials',
    description: 'Tools, cement, timber and supplies from trusted community sellers.',
  },
  {
    id: 'graphic-material',
    name: 'Graphic Material',
    description: 'Design assets, prints and creative services for businesses.',
  },
  {
    id: 'electronics',
    name: 'Electronics',
    description: 'Gadgets, accessories and tech items available from members.',
  },
  {
    id: 'clothing',
    name: 'Clothing',
    description: 'Apparel, shoes and fashion accessories from community sellers.',
  },
  {
    id: 'health-beauty',
    name: 'Health & Beauty',
    description: 'Personal care, cosmetics, and wellness products.',
  },
  {
    id: 'home-garden',
    name: 'Home & Garden',
    description: 'Furniture, decor, and gardening supplies.',
  },
  {
    id: 'books',
    name: 'Books',
    description: 'Educational materials, novels and study resources.',
  },
  {
    id: 'sports',
    name: 'Sports',
    description: 'Sports equipment, fitness gear and outdoor items.',
  },
  {
    id: 'toys',
    name: 'Toys',
    description: 'Games, toys and kids entertainment products.',
  },
  {
    id: 'services',
    name: 'Services',
    description: 'Professional services offered by group members.',
  },
];

const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    category: 'food',
    title: 'Fresh Farm Eggs',
    description: 'Pack of 30 farm-fresh eggs delivered locally.',
    price: 15000,
    sellerName: 'Jane Doe',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-2',
    category: 'construction-materials',
    title: 'Quality Cement Bags',
    description: '50kg cement bags supplied by group members at wholesale rates.',
    price: 95000,
    sellerName: 'Samuel K.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-3',
    category: 'graphic-material',
    title: 'Business Logo Design',
    description: 'Professional logo and branding package for startups.',
    price: 80000,
    sellerName: 'Amina A.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'prod-4',
    category: 'electronics',
    title: 'Wireless Earbuds',
    description: 'Bluetooth earbuds with charging case and warranty.',
    price: 120000,
    sellerName: 'David M.',
    createdAt: new Date().toISOString(),
  },
];

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const extractPersonName = (label) => {
  if (!label) return 'Member';
  const match = label.match(/^(?:Officer\s*-\s*)?(.+?)\s*\(/);
  return match ? match[1].trim() : label;
};

const ShopPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isSellerStore = Boolean(new URLSearchParams(location.search).get('seller'));
  const { user, isAuthenticated, isAdmin, isSeller } = useAuth();
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('food');
  const [products, setProducts] = useState(() => {
    const cachedProducts = readCachedProducts();
    return cachedProducts
      ? cachedProducts.filter((product) => product?.status === 'approved')
      : DEFAULT_PRODUCTS;
  });
  const [recentProductsPage, setRecentProductsPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [quickLoanOpen, setQuickLoanOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loanName, setLoanName] = useState('');
  const [loanEmail, setLoanEmail] = useState('');
  const [loanPhone, setLoanPhone] = useState('');
  const [loanAddress, setLoanAddress] = useState('');
  const [loanCity, setLoanCity] = useState('');
  const [loanCurrency, setLoanCurrency] = useState('UGX');
  const [loanSecurity, setLoanSecurity] = useState('');
  const [loanGuarantorName, setLoanGuarantorName] = useState('');
  const [loanGuarantorAddress, setLoanGuarantorAddress] = useState('');
  const [loanJurisdiction, setLoanJurisdiction] = useState('Uganda');
  const [loanWitnessName, setLoanWitnessName] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanPurpose, setLoanPurpose] = useState('');
  const [collateral, setCollateral] = useState('');
  const [loanIsGuaranteed, setLoanIsGuaranteed] = useState(true);
  const [loanType, setLoanType] = useState('guaranteed'); 
  const [buyerName, setBuyerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [propertyDescription, setPropertyDescription] = useState('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentStatus, setPaymentStatus] = useState('will_pay');
  const [handoverStatus, setHandoverStatus] = useState('will_hand_over');
  const [witnessOneName, setWitnessOneName] = useState('');
  const [witnessTwoName, setWitnessTwoName] = useState('');
  const [membersConfirmed, setMembersConfirmed] = useState(false);
  const [collateralImages, setCollateralImages] = useState([]);
  const [collateralImagePreviews, setCollateralImagePreviews] = useState([]);
  const [officerCode, setOfficerCode] = useState('');
  const [nationalIdImages, setNationalIdImages] = useState([]);
  const [nationalIdPreviews, setNationalIdPreviews] = useState([]);
  const [ninNumber, setNinNumber] = useState('');
  const [repaymentPeriod, setRepaymentPeriod] = useState('2_weeks');
  const [validOfficerCodes, setValidOfficerCodes] = useState([]);
  const [loanRequestSubmitted, setLoanRequestSubmitted] = useState(false);
  const [loanTermsAccepted, setLoanTermsAccepted] = useState(false);
  const [heroPosters, setHeroPosters] = useState([{ image_url: '/hero_bg_img.jpeg', eyebrow: '', title: '', description: '' }]);
  const [heroPosterIndex, setHeroPosterIndex] = useState(0);
  const shopNavRef = useRef(null);
  const loanPreviewUrlsRef = useRef(new Set());
  useEffect(() => () => {
    loanPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    loanPreviewUrlsRef.current.clear();
  }, []);

  useLayoutEffect(() => {
    const nav = shopNavRef.current;
    if (!nav) return undefined;

    const updateNavBottom = () => {
      document.documentElement.style.setProperty(
        '--shop-nav-bottom',
        `${Math.max(0, nav.getBoundingClientRect().bottom)}px`
      );
    };

    updateNavBottom();
    window.addEventListener('resize', updateNavBottom);
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(updateNavBottom);
    observer?.observe(nav);

    return () => {
      window.removeEventListener('resize', updateNavBottom);
      observer?.disconnect();
      document.documentElement.style.removeProperty('--shop-nav-bottom');
    };
  }, []);
  useEffect(() => {
    setLoanIsGuaranteed(loanType === 'guaranteed');
    setRepaymentPeriod(loanType === 'guaranteed' ? '2_weeks' : '2_months');
  }, [loanType]);
  useEffect(() => {
    if (!quickLoanOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get(`${API_URL}/api/quick-loans/valid-codes`);
        if (!cancelled && Array.isArray(res.data?.all)) {
          setValidOfficerCodes(res.data.all);
        }
      } catch {
        if (!cancelled) setValidOfficerCodes([]);
      }
    })();
    return () => { cancelled = true; };
  }, [quickLoanOpen]);
  useEffect(() => {
    if (!API_URL) return undefined;
    let cancelled = false;
    axios.get(`${API_URL}/api/shop/hero-poster`)
      .then((response) => {
        if (!cancelled) {
          const slides = Array.isArray(response.data?.slides)
            ? response.data.slides.filter((slide) => slide && typeof slide.image_url === 'string' && slide.image_url.trim())
            : [];
          const imageUrls = Array.isArray(response.data?.image_urls)
            ? response.data.image_urls.filter((url) => typeof url === 'string' && url.trim())
            : [];
          const posters = slides.length
            ? slides.map((slide) => ({
              image_url: slide.image_url,
              eyebrow: typeof slide.eyebrow === 'string' ? slide.eyebrow : '',
              title: typeof slide.title === 'string' ? slide.title : '',
              description: typeof slide.description === 'string' ? slide.description : '',
            }))
            : imageUrls.map((image_url) => ({ image_url, eyebrow: '', title: '', description: '' }));
          setHeroPosters(posters.length
            ? posters
            : [{ image_url: response.data?.image_url || '/hero_bg_img.jpeg', eyebrow: '', title: '', description: '' }]);
          setHeroPosterIndex(0);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (heroPosters.length < 2) return undefined;
    const intervalId = window.setInterval(() => {
      setHeroPosterIndex((currentIndex) => (currentIndex + 1) % heroPosters.length);
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [heroPosters]);
  const [loanRequestData, setLoanRequestData] = useState(null);
  const [purchaseProduct, setPurchaseProduct] = useState(null);
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('cash_hub_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCheckoutMode, setCartCheckoutMode] = useState(isAuthenticated ? 'account' : 'guest');
  const [purchaseCheckoutMode, setPurchaseCheckoutMode] = useState(isAuthenticated ? 'account' : 'guest');
  const [purchaseName, setPurchaseName] = useState('');
  const [purchaseEmail, setPurchaseEmail] = useState('');
  const [purchasePhone, setPurchasePhone] = useState('');
  const [purchaseNote, setPurchaseNote] = useState('');
  const [cartBuyerName, setCartBuyerName] = useState('');
  const [cartBuyerEmail, setCartBuyerEmail] = useState('');
  const [cartBuyerPhone, setCartBuyerPhone] = useState('');
  const [cartBuyerNote, setCartBuyerNote] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const categoryMenuRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const mobileCategoryMenuRef = useRef(null);
  const popularCategoryRowsRef = useRef({});
  const [overflowingPopularCategories, setOverflowingPopularCategories] = useState({});
  const resumedCheckout = useRef('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const checkout = params.get('checkout');
    if (!checkout || resumedCheckout.current === checkout) return;
    if (checkout === 'cart-account') {
      resumedCheckout.current = checkout;
      setCartCheckoutMode('account');
      setCartBuyerName(user?.name || '');
      setCartBuyerEmail(user?.email || '');
      setCartBuyerPhone(user?.phone || '');
      setCartOpen(true);
    } else if (checkout === 'purchase-account') {
      const product = products.find((item) => String(item.id) === params.get('product'));
      if (!product) return;
      resumedCheckout.current = checkout;
      setPurchaseCheckoutMode('account');
      setPurchaseProduct(product);
      setPurchaseName(user?.name || '');
      setPurchaseEmail(user?.email || '');
      setPurchasePhone(user?.phone || '');
      setPurchaseOpen(true);
    }
  }, [location.search, products, user]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const closeOnOutsidePointer = (event) => {
      const clickedInsideMenu = categoryMenuRef.current?.contains(event.target) ||
        mobileMenuButtonRef.current?.contains(event.target) ||
        mobileCategoryMenuRef.current?.contains(event.target);
      if (!clickedInsideMenu) setMobileMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const updateOverflow = () => {
      const next = {};
      Object.entries(popularCategoryRowsRef.current).forEach(([categoryId, row]) => {
        next[categoryId] = row.scrollWidth > row.clientWidth;
      });

      setOverflowingPopularCategories((current) => {
        const categoryIds = Object.keys(next);
        const isUnchanged = categoryIds.length === Object.keys(current).length &&
          categoryIds.every((categoryId) => current[categoryId] === next[categoryId]);
        return isUnchanged ? current : next;
      });
    };

    updateOverflow();
    const resizeObserver = new ResizeObserver(updateOverflow);
    Object.values(popularCategoryRowsRef.current).forEach((row) => resizeObserver.observe(row));
    window.addEventListener('resize', updateOverflow);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateOverflow);
    };
  }, [categories, products]);

  const saveCart = (items) => {
    window.localStorage.setItem('cash_hub_cart', JSON.stringify(items));
  };

  const addToCart = (product) => {
    if (!product.price || Number(product.price) <= 0) {
      if (product.contact_phone) {
        toast.info(`Contact seller: ${product.contact_phone}`, { duration: 5000 });
      } else {
        toast.error('No price or contact info provided for this item');
      }
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      let newCart;
      if (existing) {
        newCart = prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        newCart = [...prev, { productId: product.id, quantity: 1, product }];
      }
      saveCart(newCart);
      return newCart;
    });
    toast.success(`${product.title} added to cart`);
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const newCart = prev.filter(item => item.productId !== productId);
      saveCart(newCart);
      return newCart;
    });
  };

  const updateCartQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => {
      const newCart = prev.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      );
      saveCart(newCart);
      return newCart;
    });
  };

  const getCartProduct = (item) => item.product
    || products.find((product) => String(product.id) === String(item.productId))
    || {
      id: item.productId,
      title: item.title || 'Product',
      price: Number(item.price || 0),
      sellerName: item.sellerName || 'Member',
    };

  const getCartTotal = () => {
    return cart.reduce((total, item) => {
      const itemPrice = Number(getCartProduct(item).price || 0);
      return total + (itemPrice > 0 ? itemPrice * item.quantity : 0);
    }, 0);
  };

  const getCartItemsBySeller = () => {
    const sellers = {};
    cart.forEach(item => {
      const product = getCartProduct(item);
      const seller = product.sellerName || product.seller_name || 'Member';
      if (!sellers[seller]) {
        sellers[seller] = [];
      }
      sellers[seller].push({ ...item, product });
    });
    return sellers;
  };

  const submitOrder = async (orderData) => {
    const headers = { Authorization: `Bearer ${localStorage.getItem('access_token')}` };
    const response = await axios.post(`${API_URL}/api/orders`, orderData, { headers });
    return response.data;
  };

  const submitCheckoutOrder = async (orderData, checkoutMode) => {
    if (checkoutMode === 'account' && isAuthenticated) {
      return submitOrder(orderData);
    }
    const response = await axios.post(`${API_URL}/api/orders`, orderData, {
      headers: {},
    });
    return response.data;
  };

  const handleOpenCart = () => {
    setCartCheckoutMode(isAuthenticated ? 'account' : 'guest');
    setCartBuyerName(user?.name || '');
    setCartBuyerEmail(user?.email || '');
    setCartBuyerPhone(user?.phone || '');
    setCartOpen(true);
  };

  const handleAccountCheckout = (checkout, productId) => {
    const params = new URLSearchParams({ checkout });
    if (productId) params.set('product', productId);
    const returnTo = `/shop?${params.toString()}`;
    navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  };

  const handleCartCheckoutModeChange = (mode) => {
    setCartCheckoutMode(mode);
    if (mode === 'account') {
      setCartBuyerName((current) => current || user?.name || '');
      setCartBuyerEmail((current) => current || user?.email || '');
      setCartBuyerPhone((current) => current || user?.phone || '');
    }
  };

  const handlePurchaseCheckoutModeChange = (mode) => {
    setPurchaseCheckoutMode(mode);
    if (mode === 'account') {
      setPurchaseName((current) => current || user?.name || '');
      setPurchaseEmail((current) => current || user?.email || '');
      setPurchasePhone((current) => current || user?.phone || '');
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/orders`, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } });
      if (user?.name) {
        setOrders(res.data.filter(o => (o.sellerName || '').trim().toLowerCase() === (user.name || '').trim().toLowerCase()));
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.warn('Unable to load orders:', err);
    }
  };

  const handleCartCheckout = async () => {
    if (!cartBuyerName.trim() || !cartBuyerPhone.trim()) {
      toast.error('Please enter your name and phone number');
      return;
    }

    setOrderSubmitting(true);

    try {
      await Promise.all(
        cart.map((item) => {
          const product = getCartProduct(item);
          const total = Number(product.price || 0) * item.quantity;
          return submitCheckoutOrder({
            products: [{ productId: item.productId, quantity: item.quantity, title: product.title, price: product.price }],
            productTitle: product.title,
            productPrice: product.price,
            sellerName: product.sellerName || product.seller_name || 'Member',
            buyerName: cartBuyerName.trim(),
            buyerEmail: cartBuyerEmail.trim(),
            buyerPhone: cartBuyerPhone.trim(),
            note: cartBuyerNote.trim(),
            total: total,
            status: 'pending',
          }, cartCheckoutMode);
        })
      );

      setCart([]);
      saveCart([]);
      setCartBuyerName('');
      setCartBuyerEmail('');
      setCartBuyerPhone('');
      setCartBuyerNote('');
      setCartOpen(false);
      toast.success(`Sent ${cart.length} order(s). They will contact you by phone.`);
    } catch (error) {
      console.error('Failed to submit orders:', error);
      toast.error(error.response?.data?.detail || 'Failed to submit orders');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleDownloadLoanAgreement = async (summary = true) => {
    const pdfData = loanRequestData || {
      loan_name: loanName.trim() || 'Applicant',
      loan_email: loanEmail.trim(),
      loan_phone: loanPhone.trim(),
      borrower_address: loanAddress.trim(),
      borrower_city: loanCity.trim(),
      currency: loanCurrency,
      amount: Number(loanAmount) || 0,
      agreed_price: loanIsGuaranteed ? undefined : (Number(loanAmount) || 0),
      purpose: loanPurpose.trim(),
      collateral: collateral.trim(),
      property_description: propertyDescription.trim(),
      sale_date: saleDate,
      payment_status: paymentStatus,
      handover_status: handoverStatus,
      witness_1_name: witnessOneName.trim(),
      witness_2_name: witnessTwoName.trim(),
      seller_phone: sellerPhone.trim(),
      members_confirmed: membersConfirmed,
      collateral_images: collateralImagePreviews,
      loan_type: loanType,
      is_guaranteed: loanType === 'guaranteed',
      repayment_period: repaymentPeriod,
      buyer_name: buyerName.trim(),
      seller_name: buyerName.trim(),
      officer_code: officerCode,
      officer_name: (validOfficerCodes.find((entry) => entry.code === officerCode)?.label || '').replace(/\s*\([^)]*\)\s*$/, ''),
      nin_number: ninNumber.trim(),
      security_description: loanSecurity.trim(),
      guarantor_name: loanGuarantorName.trim(),
      guarantor_address: loanGuarantorAddress.trim(),
      jurisdiction: loanJurisdiction.trim(),
      witness_name: loanWitnessName.trim(),
    };
    const code = pdfData.officer_code || pdfData.officerCode || officerCode;
    const officer = OFFICERS.find((o) => o.code === code)
      || (pdfData.officer_name ? { name: pdfData.officer_name, code } : null);
    try {
      const { exportLoanAgreementPDF } = await import('../utils/pdfExport');
      await exportLoanAgreementPDF(pdfData, officer, {
        download: true,
        summary,
        collateralImages: loanIsGuaranteed ? [] : collateralImagePreviews,
        nationalIdImages: loanIsGuaranteed ? nationalIdPreviews : [],
        borrowerPhone: loanPhone.trim(),
        borrowerEmail: loanEmail.trim(),
        borrowerAddress: loanAddress.trim(),
        borrowerCity: loanCity.trim(),
        currency: loanCurrency,
        security: loanSecurity.trim(),
        guarantorName: loanGuarantorName.trim(),
        guarantorAddress: loanGuarantorAddress.trim(),
        jurisdiction: loanJurisdiction.trim(),
        witnessName: loanWitnessName.trim(),
      });
    } catch (error) {
      console.error('Failed to generate loan agreement PDF:', error);
      toast.error('Unable to generate the loan agreement. Please try again.');
    }
  };

  const resetQuickLoanDialogState = () => {
    loanPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    loanPreviewUrlsRef.current.clear();
    setLoanType('guaranteed');
    setLoanIsGuaranteed(true);
    setLoanRequestSubmitted(false);
    setLoanRequestData(null);
    setLoanTermsAccepted(false);
    setLoanName('');
    setLoanEmail('');
    setLoanPhone('');
    setLoanAddress('');
    setLoanCity('');
    setLoanCurrency('UGX');
    setLoanSecurity('');
    setLoanGuarantorName('');
    setLoanGuarantorAddress('');
    setLoanJurisdiction('Uganda');
    setLoanWitnessName('');
    setLoanAmount('');
    setLoanPurpose('');
    setCollateral('');
    setBuyerName('');
    setSellerPhone('');
    setPropertyDescription('');
    setSaleDate(new Date().toISOString().slice(0, 10));
    setPaymentStatus('will_pay');
    setHandoverStatus('will_hand_over');
    setWitnessOneName('');
    setWitnessTwoName('');
    setMembersConfirmed(false);
    setCollateralImages([]);
    setCollateralImagePreviews([]);
    setOfficerCode('');
    setNationalIdImages([]);
    setNationalIdPreviews([]);
    setNinNumber('');
    setRepaymentPeriod('2_weeks');
  };

  const handlePurchaseRequest = async (e) => {
    e.preventDefault();

    if (!purchaseName.trim() || !purchasePhone.trim()) {
      toast.error('Please enter your name and phone number so the seller can contact you.');
      return;
    }

    if (!purchaseProduct) {
      toast.error('No product selected for the request.');
      return;
    }

    try {
      setOrderSubmitting(true);
      await submitCheckoutOrder({
        productId: purchaseProduct.id,
        productTitle: purchaseProduct.title,
        productPrice: purchaseProduct.price,
        sellerName: purchaseProduct.sellerName || purchaseProduct.seller_name || 'Member',
        buyerName: purchaseName.trim(),
        buyerEmail: purchaseEmail.trim(),
        buyerPhone: purchasePhone.trim(),
        note: purchaseNote.trim(),
        status: 'pending',
      }, purchaseCheckoutMode);
      toast.success('Order request sent. The seller will contact you by phone.');
      setPurchaseOpen(false);
      setPurchaseName('');
      setPurchaseEmail('');
      setPurchasePhone('');
      setPurchaseNote('');
    } catch (error) {
      console.error('Failed to submit purchase request:', error);
      toast.error(error.response?.data?.detail || 'Failed to submit request');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    return resolveImageUrl(imageUrl, API_URL);
  };

  useEffect(() => {
    const cachedCategories = window.localStorage.getItem('shopCategories');
    if (cachedCategories) {
      try {
        const parsed = JSON.parse(cachedCategories);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCategories(parsed);
          return;
        }
      } catch (error) {
        console.warn('Invalid shop categories in localStorage', error);
      }
    }
    setCategories(DEFAULT_CATEGORIES);
  }, []);

  useEffect(() => {
    window.localStorage.setItem('shopCategories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    const fetchBackendProducts = async () => {
      try {
        const productsResponse = await fetchProducts();
        setProducts(productsResponse);
      } catch (error) {
        console.warn('Failed to load backend shop products', error);
        const status = error?.response?.status;
        toast.error(
          status
            ? `Could not load products (server error ${status}). Please try again.`
            : 'Could not reach the server. Check your internet connection and pull down to retry.'
        );
      }
    };

    fetchBackendProducts();
  }, []);

  useEffect(() => {
    return registerRefreshHandler(async () => {
      try {
        const productsResponse = await fetchProducts();
        setProducts(productsResponse);
      } catch (error) {
        console.warn('Failed to load backend shop products', error);
        toast.error('Could not refresh products. Pull down to try again.');
      }
      await fetchOrders();
    });
  }, [user?.name]);

  useEffect(() => {
    if (user?.name && String(user?.membership_type || '').toLowerCase() === 'seller') {
      fetchOrders();
    }
  }, [user?.name]);

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => {
      const dateA = Date.parse(a.createdAt || a.created_at || '') || 0;
      const dateB = Date.parse(b.createdAt || b.created_at || '') || 0;
      return dateB - dateA;
    }),
    [products]
  );
  const recentProductsPageCount = Math.ceil(sortedProducts.length / PRODUCTS_PER_PAGE);
  const recentProducts = sortedProducts.slice(
    (recentProductsPage - 1) * PRODUCTS_PER_PAGE,
    recentProductsPage * PRODUCTS_PER_PAGE
  );
  useEffect(() => {
    setRecentProductsPage(1);
  }, [sortedProducts]);
  useEffect(() => {
    setRecentProductsPage((page) => Math.min(page, Math.max(recentProductsPageCount, 1)));
  }, [recentProductsPageCount]);
  const popularCategories = useMemo(
    () => categories
      .map((category) => ({
        category,
        categoryProducts: sortedProducts.filter((product) => product.category === category.id),
      }))
      .sort((a, b) => b.categoryProducts.length - a.categoryProducts.length)
      .slice(0, 5),
    [categories, sortedProducts]
  );

  const applyCategoryFilter = (categoryId) => {
    setSelectedCategory(categoryId);
  };

  const handleNationalIdImageChange = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    try {
      const previews = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('Could not read the selected image'));
        reader.readAsDataURL(file);
      })));
      setNationalIdImages((current) => [...current, ...files]);
      setNationalIdPreviews((current) => [...current, ...previews]);
    } catch (error) {
      console.error('Failed to preview National ID images:', error);
      toast.error('Could not preview the selected National ID photos');
    }
  };

  const removeNationalIdImage = (indexToRemove) => {
    setNationalIdImages((current) => current.filter((_, index) => index !== indexToRemove));
    setNationalIdPreviews((current) => current.filter((_, index) => index !== indexToRemove));
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) {
      toast.error('Enter a category name');
      return;
    }

    const slug = slugify(trimmedName);
    if (!slug) {
      toast.error('Category name must contain valid letters or numbers');
      return;
    }

    if (categories.some((category) => category.id === slug)) {
      toast.error('This category already exists');
      return;
    }

    setCategories([
      ...categories,
      {
        id: slug,
        name: trimmedName,
        description: newCategoryDescription || 'New product category added by admin.',
      },
    ]);
    setNewCategoryName('');
    setNewCategoryDescription('');
    toast.success('New category added');
    setAddCategoryOpen(false);
  };

  const handleRequestQuickLoan = async (e) => {
  e.preventDefault();
  if (!loanName.trim() || !loanAmount.trim()) {
    toast.error('Please fill your name and loan amount');
    return;
  }

  if (Number(loanAmount) <= 0) {
    toast.error('Loan amount must be greater than 0');
    return;
  }

  if (!loanTermsAccepted) {
    toast.error('Please agree to the loan terms and conditions');
    return;
  }

  const validEntry = validOfficerCodes.find(v => v.code === officerCode) || null;
  const staticOfficer = OFFICERS.find(o => o.code === officerCode) || null;
  const officer = validEntry
    ? { name: extractPersonName(validEntry.label), code: validEntry.code }
    : staticOfficer
      ? { name: staticOfficer.name, code: staticOfficer.code }
      : null;

  if (loanIsGuaranteed && !officer) {
    toast.error('Please enter a valid officer code for guaranteed loan');
    return;
  }

  if (loanIsGuaranteed) {
    if (ninNumber.trim().length !== 14) {
      toast.error('Please enter a valid 14-character NIN number');
      return;
    }
    if (nationalIdImages.length < 2) {
      toast.error('Please upload at least two National ID photos (front and back)');
      return;
    }
    if (!loanAddress.trim() || !loanCity.trim()) {
      toast.error('Please enter the borrower address and city');
      return;
    }
    if (!loanSecurity.trim()) {
      toast.error('Please describe the pledged security / property');
      return;
    }
    if (!loanGuarantorName.trim()) {
      toast.error('Please enter a guarantor name');
      return;
    }
  }

  if (!loanIsGuaranteed && !collateral.trim()) {
    toast.error('Please provide collateral details for collateral-backed loan');
    return;
  }
  if (!loanIsGuaranteed && !buyerName.trim()) {
    toast.error('Please enter the seller or guarantor name');
    return;
  }
  if (!loanIsGuaranteed && (!sellerPhone.trim() || !propertyDescription.trim() || !saleDate)) {
    toast.error('Please complete the selling agreement details');
    return;
  }
  if (!loanIsGuaranteed && !membersConfirmed) {
    toast.error('Please confirm both parties are group members');
    return;
  }
  if (!loanIsGuaranteed && collateralImages.length === 0) {
    toast.error('Please upload at least one security / pledged property photo');
    return;
  }
  try {
    const formData = new FormData();
    formData.append('loan_name', loanName.trim());
    formData.append('loan_email', loanEmail.trim());
    formData.append('loan_phone', loanPhone.trim());
    formData.append('amount', String(Number(loanAmount))); // FormData needs strings
    formData.append('purpose', loanPurpose.trim());
    formData.append('collateral', collateral.trim());
    formData.append('is_guaranteed', String(loanIsGuaranteed));
    formData.append('officer_code', officerCode || '');
    formData.append('officer_name', officer?.name || '');
    formData.append('buyer_name', buyerName.trim() || '');
    formData.append('currency', loanIsGuaranteed ? (loanCurrency || 'UGX') : 'UGX');
    formData.append('borrower_address', loanAddress.trim());
    formData.append('borrower_city', loanCity.trim());
    formData.append('security_description', loanSecurity.trim());
    formData.append('guarantor_name', loanGuarantorName.trim());
    formData.append('guarantor_address', loanGuarantorAddress.trim());
    formData.append('jurisdiction', loanJurisdiction.trim());
    formData.append('witness_name', loanWitnessName.trim());
    if (loanIsGuaranteed) {
      formData.append('nin_number', ninNumber.trim());
      formData.append('repayment_period', repaymentPeriod);
      formData.append('agreement_interest_rate', String(Number(loanAmount) > 50000 ? 10 : (repaymentPeriod === '1_month' ? 20 : 10)));
    } else {
      formData.append('seller_name', buyerName.trim());
      formData.append('sale_date', saleDate);
      formData.append('property_description', propertyDescription.trim());
      formData.append('payment_status', paymentStatus);
      formData.append('handover_status', handoverStatus);
      formData.append('seller_phone', sellerPhone.trim());
      formData.append('witness_1_name', witnessOneName.trim());
      formData.append('witness_2_name', witnessTwoName.trim());
      formData.append('members_confirmed', String(membersConfirmed));
      const preparedImages = await prepareImagesForUpload(collateralImages);
      preparedImages.forEach((image) => formData.append('collateral_images', image));
    }
    if (loanIsGuaranteed) {
      const preparedImages = await prepareImagesForUpload(nationalIdImages);
      preparedImages.forEach((image) => formData.append('national_id_images', image));
    }

    const headers = isAuthenticated 
      ? { Authorization: `Bearer ${localStorage.getItem('access_token')}` } 
      : {};

    const response = await axios.post(`${API_URL}/api/quick-loans/request`, formData, {
      headers,
    });

    setLoanRequestSubmitted(true);
    setLoanRequestData(response.data);
    toast.success('Quick loan request submitted to the treasurer for approval!');
  } catch (error) {
    console.error('Failed to submit quick loan request:', error);
    const errorDetail = error.response?.data?.detail;
    const message = typeof errorDetail === 'string' 
      ? errorDetail 
      : Array.isArray(errorDetail) 
        ? errorDetail.map(e => e.msg).join(', ')
        : 'Failed to submit quick loan request. Please try again.';
    toast.error(message);
  }
};

const handleOpenPurchase = (product) => {
    if (!product.price || Number(product.price) <= 0) {
      if (product.contact_phone) {
        toast.info(`Contact seller: ${product.contact_phone}`, { duration: 5000 });
      } else {
        toast.error('No price or contact info provided for this item');
      }
      return;
    }
    setPurchaseProduct(product);
    setPurchaseCheckoutMode(isAuthenticated ? 'account' : 'guest');
    setPurchaseName(user?.name || '');
    setPurchaseEmail(user?.email || '');
    setPurchasePhone(user?.phone || '');
    setPurchaseOpen(true);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (query) navigate(`/category/all?search=${encodeURIComponent(query)}`);
  };

  const handleOpenProduct = (product, event) => {
    saveProductReturnPosition(location, product.id, event.currentTarget);
    navigate(`/product/${product.id}`);
  };

  const activeHeroPoster = heroPosters[heroPosterIndex] || heroPosters[0];

  return (
    <div className="min-h-screen bg-transparent">
      <Toaster position="top-right" />
      
{/* Top Navigation Bar */}
        <nav ref={shopNavRef} className="shop-marketplace-nav sticky top-0 z-40 bg-transparent">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Mobile top bar - search + cart on right, hamburger on left */}
            <div className="flex lg:hidden items-center gap-2 py-2">
              {isSellerStore && <AppBackButton fallbackPath="/" iconOnly className="shrink-0" />}
              <button
                type="button"
                ref={mobileMenuButtonRef}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-[#172B12]"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
              <form onSubmit={handleSearchSubmit} className="flex min-w-0 flex-1 items-center gap-2">
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search products..."
                  className="min-w-0 flex-1 rounded-full border border-slate-300 bg-[#F7FAF3] px-4 py-2 text-sm focus:border-[#2B6F38] focus:ring-2 focus:ring-[#2B6F38]/20"
                />
                <Button
                  type="submit"
                  className="bg-[#172B12] text-white hover:bg-[#0f2409] rounded-full px-3"
                >
                  <Search className="h-4 w-4" />
                </Button>
              </form>
              <Button
                onClick={handleOpenCart}
                className="bg-white text-[#172B12] border border-[#172B12] hover:bg-[#ECF8E9] relative"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="sr-only">Cart</span>
                {cart.length > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D05A49] px-1 text-[10px] font-bold text-white">
                    {cart.reduce((total, item) => total + Number(item.quantity || 0), 0)}
                  </span>
                )}
              </Button>
            </div>
           
           {/* Desktop/Tablet: Navigation */}
           <div className="hidden lg:flex items-center justify-between h-16">
             {/* Left section - All Categories with side nav */}
             <div className="flex flex-col">
               <div className="flex items-center gap-2">
                 <div className="relative" ref={categoryMenuRef}>
                   <button
                     type="button"
                     onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                     className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition ${selectedCategory === 'all' ? 'bg-[#172B12] text-white' : 'bg-white text-[#172B12] border border-slate-200 hover:bg-[#ECF8E9]'}`}
                   >
                     All Categories
                   </button>
                   
                   {/* Side navigation sheet for all categories */}
                   {mobileMenuOpen && (
                     <div className="absolute left-0 top-full mt-2 w-80 max-h-96 bg-white border border-slate-200 rounded-lg shadow-lg p-4 overflow-y-auto">
                         <div className="flex flex-col gap-2">
                           {categories.map((category) => {
                             const Icon = ICON_MAP[category.id] || Sparkles;
                             return (
                               <button
                                 key={category.id}
                                 type="button"
                                 onClick={() => { navigate(`/category/${category.id}`); setMobileMenuOpen(false); }}
                                 className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium text-left transition ${selectedCategory === category.id ? 'bg-[#172B12] text-white' : 'bg-white text-[#172B12] border border-slate-200 hover:bg-[#ECF8E9]'}`}
                               >
                                 <Icon className="h-4 w-4" />
                                 {category.name}
                               </button>
                             );
                           })}
                         </div>
                     </div>
                   )}
                 </div>
                 
                 {/* Show only first 5 popular categories inline */}
{categories.slice(0, 5).map((category) => {
                     const Icon = ICON_MAP[category.id] || Sparkles;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => { navigate(`/category/${category.id}`); }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition ${selectedCategory === category.id ? 'bg-[#172B12] text-white' : 'bg-white text-[#172B12] border border-slate-200 hover:bg-[#ECF8E9]'}`}
                      >
                        <Icon className="h-4 w-4" />
                        {category.name}
                      </button>
                    );
                  })}
               </div>
               
{/* Search bar below categories */}
               <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 mt-3">
                  <Input
                   type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search products, sellers, or descriptions"
                    className="w-64 rounded-full border border-slate-300 bg-[#F7FAF3] px-4 py-2 text-sm focus:border-[#2B6F38] focus:ring-2 focus:ring-[#2B6F38]/20"
                  />
                  <Button
                   type="submit"
                    className="bg-[#172B12] text-white hover:bg-[#0f2409] rounded-full px-4"
                  >
                    <Search className="h-4 w-4" />
                 </Button>
               </form>
             </div>
             
             {/* Cart button - on the right for desktop */}
             <div className="flex items-center gap-2">
               <Button
                 onClick={handleOpenCart}
                 className="bg-white text-[#172B12] border border-[#172B12] hover:bg-[#ECF8E9] relative"
               >
                 <ShoppingCart className="h-4 w-4 mr-2" />
                 Cart ({cart.length})
               </Button>
             </div>
           </div>
           
            {/* Mobile: Category dropdown - scrollable */}
             {mobileMenuOpen && (
               <div ref={mobileCategoryMenuRef} className="lg:hidden pb-4 space-y-4 overflow-y-auto max-h-96 w-full">
                 <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                              <button
                                type="button"
                                onClick={() => { navigate('/'); setMobileMenuOpen(false); }}
                                className={`px-3 py-2 rounded-full text-sm font-medium text-left transition bg-white text-[#172B12] border border-slate-200 hover:bg-[#ECF8E9]`}
                              >
                                All Categories
                              </button>
                    {categories.map((category) => {
                       const Icon = ICON_MAP[category.id] || Sparkles;
                      return (
                        <button
                         key={category.id}
                         type="button"
                         onClick={() => { navigate(`/category/${category.id}`); setMobileMenuOpen(false); }}
                         className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium text-left transition ${selectedCategory === category.id ? 'bg-[#172B12] text-white' : 'bg-white text-[#172B12] border border-slate-200 hover:bg-[#ECF8E9]'}`}
                       >
                         <Icon className="h-4 w-4" />
                         {category.name}
                       </button>
                     );
                   })}
                </div>
             </div>
           )}
         </div>
       </nav>

      <div className="relative z-10 flex min-h-[calc(100svh-10rem)] w-full items-end overflow-visible bg-[#F5FBF2]">
          {heroPosters.map((poster, index) => (
            <img
              key={poster.image_url}
              src={poster.image_url}
              alt=""
              aria-hidden="true"
              className={`absolute inset-x-0 -top-24 h-[calc(100%+15.5rem)] w-full object-cover transition-opacity duration-1000 lg:-top-28 lg:h-[calc(100%+16.5rem)] ${index === heroPosterIndex ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div className="absolute inset-x-0 -top-24 h-[calc(100%+15.5rem)] bg-black/20 lg:-top-28 lg:h-[calc(100%+16.5rem)]" />
          {(activeHeroPoster?.eyebrow || activeHeroPoster?.title || activeHeroPoster?.description) && (
            <div className="pointer-events-none absolute inset-x-4 top-20 z-10 mx-auto max-w-7xl text-left text-white sm:inset-x-8 sm:top-24 lg:inset-x-10 lg:top-28">
              <div className="max-w-2xl space-y-2">
                {activeHeroPoster.eyebrow && (
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm">
                    {activeHeroPoster.eyebrow}
                  </p>
                )}
                {activeHeroPoster.title && (
                  <h1 className="text-xl font-extrabold leading-tight tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl lg:text-4xl">
                    {activeHeroPoster.title}
                  </h1>
                )}
                {activeHeroPoster.description && (
                  <p className="max-w-xl text-sm font-medium leading-5 drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)] sm:text-base sm:leading-6">
                    {activeHeroPoster.description}
                  </p>
                )}
              </div>
            </div>
          )}
          <div className="relative mx-auto w-full max-w-7xl space-y-8 px-4 pt-16 pb-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
                className="h-auto w-fit rounded-full bg-[#172B12] px-5 py-3 text-lg font-semibold text-white hover:bg-[#0f2409]"
              >
                Go to dashboard
              </Button>
              <Button
                onClick={() => setQuickLoanOpen(true)}
                className="hero-rgb-button hero-quick-loan h-auto w-fit rounded-full px-5 py-3 text-lg font-semibold text-[#172B12]"
              >
                <FastForward className="mr-2 h-5 w-5" />
                Quick Loan
              </Button>
            </div>
          </div>
          <div className="pointer-events-none absolute right-6 top-6 hidden h-32 w-32 rounded-full bg-[#D8E4D3]/60 blur-2xl md:block" />
      </div>

      <div className="relative z-20 mx-auto -mt-[3px] max-w-7xl space-y-10 bg-transparent px-4 pb-8 sm:px-6 lg:px-8">
<Card className="rounded-none border-0 bg-transparent p-0 shadow-none">
          <CardContent className="p-0">
            <div className="space-y-5">
              {popularCategories.map(({ category, categoryProducts }, index) => {
                    const Icon = ICON_MAP[category.id] || Sparkles;
                    const categoryHeading = (
                      <div className="flex w-fit items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <Icon className="h-5 w-5 shrink-0 text-[#2B6F38]" />
                          <p className="truncate text-base font-semibold text-[#1B3A16]">{category.name}</p>
                        </div>
                      </div>
                    );

                    return (
                      <div key={category.id} className={`space-y-3 ${index === 0 ? 'bg-transparent' : ''}`}>
                        {index !== 0 && categoryHeading}

                        {categoryProducts.length === 0 ? (
                          <div className={`flex items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 ${index === 0 ? 'bg-transparent' : 'bg-gradient-to-br from-[#F7FAF3] to-[#EBF5E8]'} px-6 py-8 text-center`}>
                            <div>
                              <svg className="w-10 h-10 mx-auto text-[#4B5A45] mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0h-2m-2 0h-6m-2 0H6m16 10H4a2 2 0 01-2-2v-5a2 2 0 012-2h2m8-4v4m4-4v4m4-4v4M8 7h.01M12 7h.01M16 7h.01" /></svg>
                              <p className="text-sm text-[#4B5A45]">No products in this category yet.</p>
                            </div>
                          </div>
                        ) : (
                          <div className="relative">
                            {overflowingPopularCategories[category.id] && (
                              <>
                              <button
                                type="button"
                                onClick={() => {
                                  const row = document.querySelector(`[data-popular-row="${category.id}"]`);
                                  row?.scrollBy({ left: -360, behavior: 'smooth' });
                                }}
                                className="inline-flex absolute left-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-[#172B12] hover:bg-[#ECF8E9] shadow-md"
                                aria-label={`Scroll ${category.name} products left`}
                              >
                                ‹
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const row = document.querySelector(`[data-popular-row="${category.id}"]`);
                                  row?.scrollBy({ left: 360, behavior: 'smooth' });
                                }}
                                className="inline-flex absolute right-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-[#172B12] hover:bg-[#ECF8E9] shadow-md"
                                aria-label={`Scroll ${category.name} products right`}
                              >
                                ›
                              </button>
                              </>
                            )}
                            <div
                              ref={(row) => {
                                if (row) {
                                  popularCategoryRowsRef.current[category.id] = row;
                                } else {
                                  delete popularCategoryRowsRef.current[category.id];
                                }
                              }}
                              data-popular-row={category.id}
                               className="flex gap-4 overflow-x-auto pb-2 px-10 hide-scrollbar overscroll-x-contain"
                            >
{categoryProducts.slice(0, 6).map((product) => {
                                const displayImage = product.image_urls?.[0] || product.image_url;
                                return (
                                  <div key={product.id} data-product-return-id={String(product.id)} className="relative w-44 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(event) => handleOpenProduct(product, event)}
                                      className={`w-full rounded-2xl border border-slate-200 ${index === 0 ? 'bg-transparent' : 'bg-white'} text-left shadow-sm transition-all duration-200 hover:shadow-md hover:border-[#2B6F38]/50 group`}
                                    >
                                    {displayImage ? (
                                      <div className={`overflow-hidden rounded-t-2xl ${index === 0 ? 'bg-transparent' : 'bg-[#F4F8EF]'} relative`}>
                                        <img
                                          src={getProductThumbnailUrl(getImageUrl(displayImage))}
                                          alt={product.title}
                                          loading="lazy"
                                          decoding="async"
                                          className="h-28 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                      </div>
                                    ) : (
                                      <div className={`flex h-28 items-center justify-center rounded-t-2xl ${index === 0 ? 'bg-white/80 backdrop-blur-sm' : 'bg-gradient-to-br from-[#F4F8EF] to-[#E8F0E3]'} border-b border-slate-200`}>
                                        <span className="text-xs text-[#4B5A45]">No image</span>
                                      </div>
                                    )}
                                    <div className={`rounded-b-2xl p-3 ${index === 0 ? 'bg-white/90' : ''}`}>
                                      <p className="line-clamp-2 text-xs font-semibold leading-4 text-[#172B12] mb-1">{product.title}</p>
                                      {product.price !== null && product.price !== undefined && Number(product.price) > 0 ? (
                                        <p className="text-xs font-bold text-[#2B6F38] mb-2">UGX {Number(product.price).toLocaleString()}</p>
                                      ) : (
                                        <p className="text-xs font-bold text-[#D48C70] mb-2">Contact seller</p>
                                      )}
                                      {Number(product.price) > 0 ? (
                                        <div
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            addToCart(product);
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              addToCart(product);
                                            }
                                          }}
                                          className="inline-flex items-center gap-1 text-xs text-[#172B12] hover:text-[#2B6F38] font-medium cursor-pointer"
                                        >
                                          <ShoppingCart className="h-3 w-3" />
                                          Add to Cart
                                        </div>
                                      ) : product.contact_phone ? (
                                        <div className="flex items-center gap-2">
                                          <a
                                            href={`tel:${product.contact_phone}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 text-xs text-[#172B12] hover:text-[#2B6F38] font-medium"
                                          >
                                            <Phone className="h-3 w-3" />
                                            Call
                                          </a>
                                          <a
                                            href={`https://wa.me/${product.contact_phone.replace(/[^0-9]/g, '')}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 text-xs text-[#25D366] hover:text-[#128C7E] font-medium"
                                          >
                                            <MessageCircle className="h-3 w-3" />
                                            WhatsApp
                                          </a>
                                        </div>
                                      ) : (
                                        <p className="text-[10px] text-slate-500">No contact info</p>
                                      )}
                                    </div>
                                    </button>
                                    <ProductShareButton product={product} className="absolute right-2 top-2 z-10" />
                                  </div>
                                );
                              })}

                              {categoryProducts.length > 6 && (
                                <button
                                  type="button"
                                  onClick={() => navigate(`/category/${category.id}`)}
                                  className="snap-start flex h-full min-h-[116px] shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-[#2B6F38] bg-[#ECF8E9] px-4 text-center text-sm font-semibold text-[#172B12] hover:bg-[#2B6F38] hover:text-white transition-colors duration-200 w-44"
                                >
                                  <div className="text-center">
                                    <svg className="w-6 h-6 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                                    See more
                                  </div>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </CardContent>
            </Card>

            <Card className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Sparkles className="h-5 w-5 text-[#2B6F38]" /> Quick loan service
                </CardTitle>
                <CardDescription>
                  Fast funding for urgent buyer needs, even before registration.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#4B5A45]">
                  Request a quick loan to cover urgent purchases or keep your business moving while you wait for buyer payments.
                </p>
              </CardContent>
              <CardFooter>
                <Button onClick={() => setQuickLoanOpen(true)} className="bg-[#172B12] text-white hover:bg-[#0f2409] rounded-full">Request quick loan</Button>
              </CardFooter>
            </Card>

            <Card className="relative overflow-hidden rounded-3xl border border-[#B9D2B2] bg-gradient-to-br from-[#F5FAF2] via-white to-[#E8F3E4] p-5 shadow-sm dark:border-[#49634D] dark:from-[#17231A] dark:via-[#202C23] dark:to-[#26392A]">
              <CardHeader className="relative z-10 p-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2B6F38]/10 text-[#2B6F38] dark:bg-[#A8D5A6]/15 dark:text-[#A8D5A6]">
                      <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <CardTitle className="text-lg text-[#172B12] dark:text-[#EEF7EE]">Class One Savings Group (C1SGroup)</CardTitle>
                      <CardDescription className="mt-1 text-sm text-[#4B5A45] dark:text-[#C7D5C9]">
                        Save together. Sell together. Share year-end profits.
                      </CardDescription>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#A8C9A2] bg-[#E4F2DF] px-3 py-1.5 text-xs font-bold text-[#22592D] dark:border-[#648269] dark:bg-[#304A35] dark:text-[#C3E8BD]">
                    Free to join
                  </span>
                </div>
              </CardHeader>
              <CardContent className="relative z-10 px-0 pb-0 pt-3">
                <details className="group">
                  <summary className="w-fit cursor-pointer text-sm font-semibold text-[#2B6F38] underline-offset-4 hover:underline dark:text-[#A8D5A6]">
                    See membership options
                  </summary>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                    <p className="rounded-xl border border-[#DCE8D8] bg-white/80 p-3 text-[#4B5A45] dark:border-[#3D5141] dark:bg-[#26342A]/90 dark:text-[#C7D5C9]">
                      <Users className="mb-1 h-4 w-4 text-[#2B6F38] dark:text-[#A8D5A6]" aria-hidden="true" />
                      <span className="font-semibold text-[#172B12] dark:text-[#EEF7EE]">Ordinary:</span> Save and share year-end profits.
                    </p>
                    <p className="rounded-xl border border-[#DCE8D8] bg-white/80 p-3 text-[#4B5A45] dark:border-[#3D5141] dark:bg-[#26342A]/90 dark:text-[#C7D5C9]">
                      <Store className="mb-1 h-4 w-4 text-[#2B6F38] dark:text-[#A8D5A6]" aria-hidden="true" />
                      <span className="font-semibold text-[#172B12] dark:text-[#EEF7EE]">Seller:</span> List products for the community.
                    </p>
                    <p className="rounded-xl border border-[#DCE8D8] bg-white/80 p-3 text-[#4B5A45] dark:border-[#3D5141] dark:bg-[#26342A]/90 dark:text-[#C7D5C9]">
                      <Crown className="mb-1 h-4 w-4 text-[#2B6F38] dark:text-[#A8D5A6]" aria-hidden="true" />
                      <span className="font-semibold text-[#172B12] dark:text-[#EEF7EE]">Premium:</span> More benefits and business support.
                    </p>
                  </div>
                </details>
                <Button onClick={() => navigate('/register')} className="mt-3 rounded-full bg-[#2B6F38] px-5 text-white hover:bg-[#22592D] dark:bg-[#A8D5A6] dark:text-[#17231A] dark:hover:bg-[#C3E8BD]">
                  Join for free <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>

            <section className="space-y-6">
              {recentProducts.length === 0 ? (
                <Card className="border border-slate-200 bg-white shadow-sm w-full max-w-3xl">
                  <CardContent className="p-6">
                    <p className="text-sm text-[#4B5A45]">No products have been listed yet. Members can add products from their dashboard.</p>
                  </CardContent>
                </Card>
              ) : (
                <ScrollableProductGrid
                  key={recentProductsPage}
                  products={recentProducts}
                  getImageUrl={getImageUrl}
                  onAddToCart={addToCart}
                  onBuyNow={handleOpenPurchase}
                  label="Recent products"
                />
              )}
              {recentProductsPageCount > 1 && (
                <div className="flex items-center justify-center gap-4">
                  <Button
                    variant="outline"
                    disabled={recentProductsPage === 1}
                    onClick={() => setRecentProductsPage((page) => page - 1)}
                  >
                    Previous page
                  </Button>
                  <span className="text-sm text-[#4B5A45]">
                    Page {recentProductsPage} of {recentProductsPageCount}
                  </span>
                  <Button
                    variant="outline"
                    disabled={recentProductsPage >= recentProductsPageCount}
                    onClick={() => setRecentProductsPage((page) => page + 1)}
                  >
                    Next page
                  </Button>
                </div>
              )}
        </section>
      </div>

      <Dialog open={quickLoanOpen} onOpenChange={(open) => {
          if (!open) {
            resetQuickLoanDialogState();
          }
          setQuickLoanOpen(open);
        }}>
        <DialogContent belowStickyNav className="sm:max-w-lg max-h-[80vh] flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Request a quick loan</DialogTitle>
            <DialogDescription>Fill in your contact details and we will follow up with loan terms.</DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 px-1">
          {loanRequestSubmitted ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-lg font-semibold text-[#172B12]">Loan request received</p>
                <p className="mt-2 text-sm text-slate-600">
                  Your quick loan request has been submitted to the treasurer for approval.
                  You can download the loan agreement manually below if you want a copy now.
                </p>
                <div className="mt-4 text-sm text-slate-700">
                  <p><span className="font-semibold">Name:</span> {loanRequestData?.loanName || loanRequestData?.loan_name}</p>
                  <p><span className="font-semibold">Email:</span> {loanRequestData?.loanEmail || loanRequestData?.loan_email || 'Not provided'}</p>
                  <p><span className="font-semibold">Phone:</span> {loanRequestData?.loanPhone || loanRequestData?.loan_phone || 'Not provided'}</p>
                  {loanIsGuaranteed && (loanRequestData?.borrower_address || loanRequestData?.borrower_city) && (
                    <p><span className="font-semibold">Address:</span> {[loanRequestData?.borrower_address, loanRequestData?.borrower_city].filter(Boolean).join(', ')}</p>
                  )}
                  {loanIsGuaranteed && loanRequestData?.security_description && (
                    <p><span className="font-semibold">Security:</span> {loanRequestData.security_description}</p>
                  )}
                  {loanIsGuaranteed && loanRequestData?.guarantor_name && (
                    <p><span className="font-semibold">Guarantor:</span> {loanRequestData.guarantor_name}</p>
                  )}
                  <p><span className="font-semibold">Amount:</span> {(loanRequestData?.currency || 'UGX')} {Number(loanRequestData?.loanAmount || loanRequestData?.amount || 0).toLocaleString()}</p>
                  {loanIsGuaranteed ? (
                    <>
                      <p><span className="font-semibold">Interest:</span> {(loanRequestData?.currency || 'UGX')} {Math.round((loanRequestData?.interest_amount || (Number(loanRequestData?.loanAmount || loanRequestData?.amount || 0) * (Number(loanRequestData?.loanAmount || loanRequestData?.amount || 0) > 50000 ? 0.1 : (loanRequestData?.repayment_period === '1_month' ? 0.2 : 0.1))))).toLocaleString()}</p>
                      <p><span className="font-semibold">Total Repayment:</span> {(loanRequestData?.currency || 'UGX')} {Math.round((loanRequestData?.total_due || (Number(loanRequestData?.loanAmount || loanRequestData?.amount || 0) * (Number(loanRequestData?.loanAmount || loanRequestData?.amount || 0) > 50000 ? 1.1 : (loanRequestData?.repayment_period === '1_month' ? 1.2 : 1.1))))).toLocaleString()}</p>
                    </>
                  ) : (
                    <>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <form id="quick-loan-form" onSubmit={handleRequestQuickLoan} className="space-y-4">
              <div className="mb-4">
                <Label className="text-sm font-medium text-slate-700">Loan type</Label>
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <label className="inline-flex items-center">
                    <input 
                      type="radio" 
                      name="loan-type" 
                      checked={loanType === 'guaranteed'} 
                      onChange={() => setLoanType('guaranteed')} 
                      className="mr-2"
                    />
                    <span className="ml-2">Guaranteed (by loans officer)</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input 
                      type="radio" 
                      name="loan-type" 
                      checked={loanType === 'collateral-backed'} 
                      onChange={() => setLoanType('collateral-backed')} 
                      className="mr-2"
                    />
                    <span className="ml-2">Collateral-Backed / Selling</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan-name" className="text-sm font-medium text-slate-700">{loanType === 'collateral-backed' ? 'Buyer full name' : 'Full name'}</Label>
                <Input id="loan-name" value={loanName} onChange={(e) => setLoanName(e.target.value)} placeholder="Your name" required />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="loan-email" className="text-sm font-medium text-slate-700">Email</Label>
                <Input id="loan-email" type="email" value={loanEmail} onChange={(e) => setLoanEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              
               <div className="space-y-2">
                 <Label htmlFor="loan-phone" className="text-sm font-medium text-slate-700">Phone number</Label>
                 <Input id="loan-phone" value={loanPhone} onChange={(e) => setLoanPhone(e.target.value)} placeholder="07XXXXXXXX" required />
               </div>
              
                {loanType === 'guaranteed' && <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Repayment Period</Label>
                  <div className="flex flex-wrap items-center gap-4 mt-2">
                    {[{ value: '2_weeks', label: '2 weeks' }, { value: '1_month', label: '1 month' }].map((period) => (
                      <label key={period.value} className="inline-flex items-center">
                        <input
                          type="radio"
                          name="repayment-period"
                          checked={repaymentPeriod === period.value}
                          onChange={() => setRepaymentPeriod(period.value)}
                          className="mr-2"
                        />
                        <span className="ml-2">{period.label}</span>
                      </label>
                    ))}
                  </div>
                </div>}

                {loanType === 'guaranteed' && <div className="space-y-2">
                  <Label htmlFor="loan-amount" className="text-sm font-medium text-slate-700">
                    Loan amount
                  </Label>
                  <div className="flex gap-2">
                    <Input id="loan-amount" type="number" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} placeholder="e.g. 100000" required className="flex-1" />
                    <select
                      id="loan-currency"
                      value={loanCurrency}
                      onChange={(e) => setLoanCurrency(e.target.value)}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2B6F38] focus:ring-2 focus:ring-[#2B6F38]/20"
                    >
                      <option value="UGX">UGX</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="KES">KES</option>
                      <option value="TZS">TZS</option>
                    </select>
                  </div>
                  {loanAmount && Number(loanAmount) > 0 && loanType === 'guaranteed' && (
                    <div className="bg-[#F5F7F5] rounded-lg p-3 text-xs text-[#5C665D] space-y-1">
                      <div className="flex justify-between"><span>Amount:</span><span className="font-numbers font-semibold">{loanCurrency} {Number(loanAmount).toLocaleString()}</span></div>
                      <div className="flex justify-between"><span>Interest ({Number(loanAmount) > 50000 ? '10%' : (repaymentPeriod === '1_month' ? '20%' : '10%')}):</span><span className="font-numbers font-semibold">{loanCurrency} {Math.round(Number(loanAmount) * (Number(loanAmount) > 50000 ? 0.1 : (repaymentPeriod === '1_month' ? 0.2 : 0.1))).toLocaleString()}</span></div>
                      <div className="flex justify-between border-t border-[#E8EBE8] pt-1 mt-1"><span>Total Repayment:</span><span className="font-numbers font-bold text-[#172B12]">{loanCurrency} {Math.round(Number(loanAmount) * (1 + (Number(loanAmount) > 50000 ? 0.1 : (repaymentPeriod === '1_month' ? 0.2 : 0.1)))).toLocaleString()}</span></div>
                    </div>
                  )}
                </div>}
                {loanType === 'guaranteed' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="loan-address" className="text-sm font-medium text-slate-700">Borrower Address</Label>
                      <Input id="loan-address" value={loanAddress} onChange={(e) => setLoanAddress(e.target.value)} placeholder="Street address" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-city" className="text-sm font-medium text-slate-700">City, State, Zip Code</Label>
                      <Input id="loan-city" value={loanCity} onChange={(e) => setLoanCity(e.target.value)} placeholder="e.g. Kampala, Uganda" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-security" className="text-sm font-medium text-slate-700">Security / Pledged Property</Label>
                      <Textarea id="loan-security" value={loanSecurity} onChange={(e) => setLoanSecurity(e.target.value)} placeholder="e.g. House Sofas - brand, model, condition" required rows={2} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guarantor-name" className="text-sm font-medium text-slate-700">Guarantor Name</Label>
                      <Input id="guarantor-name" value={loanGuarantorName} onChange={(e) => setLoanGuarantorName(e.target.value)} placeholder="Full name of guarantor" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guarantor-address" className="text-sm font-medium text-slate-700">Guarantor Address</Label>
                      <Input id="guarantor-address" value={loanGuarantorAddress} onChange={(e) => setLoanGuarantorAddress(e.target.value)} placeholder="Guarantor street address" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-jurisdiction" className="text-sm font-medium text-slate-700">Governing Law / Jurisdiction</Label>
                      <Input id="loan-jurisdiction" value={loanJurisdiction} onChange={(e) => setLoanJurisdiction(e.target.value)} placeholder="e.g. Uganda" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-witness" className="text-sm font-medium text-slate-700">Witness Name (optional)</Label>
                      <Input id="loan-witness" value={loanWitnessName} onChange={(e) => setLoanWitnessName(e.target.value)} placeholder="Full name of witness" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-purpose" className="text-sm font-medium text-slate-700">Loan purpose</Label>
                      <Textarea id="loan-purpose" value={loanPurpose} onChange={(e) => setLoanPurpose(e.target.value)} placeholder="Tell us why you need this loan" required rows={2} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loan-nin" className="text-sm font-medium text-slate-700">NIN number</Label>
                      <Input
                        id="loan-nin"
                        value={ninNumber}
                        onChange={(e) => setNinNumber(e.target.value)}
                        placeholder="Enter your 14-character NIN"
                        maxLength={14}
                        required
                      />
                      <p className="text-xs text-slate-500">Enter the NIN printed on your National ID.</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="national-id-images" className="text-sm font-medium text-slate-700">National ID photos (front and back)</Label>
                      <Input
                        id="national-id-images"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleNationalIdImageChange}
                      />
                      <p className="text-xs text-slate-500">Upload at least two images. You can add more or remove and replace a photo before submitting.</p>
                      {nationalIdPreviews.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {nationalIdPreviews.map((src, index) => (
                            <div key={`${index}-${src.slice(0, 24)}`} className="space-y-1">
                              <img src={src} alt={`National ID ${index === 0 ? 'front' : index === 1 ? 'back' : `image ${index + 1}`}`} className="h-28 w-full rounded object-cover" />
                              <p className="text-xs text-slate-600">{index === 0 ? 'Front' : index === 1 ? 'Back' : `Additional photo ${index - 1}`}</p>
                              <button type="button" onClick={() => removeNationalIdImage(index)} className="text-xs text-red-600 hover:text-red-800">
                                Remove photo
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officer-code" className="text-sm font-medium text-slate-700">Officer Code</Label>
                      <Input id="officer-code" value={officerCode} onChange={(e) => setOfficerCode(e.target.value)} placeholder="Enter officer code" required />
                    </div>
                  </>
                )}

              {loanType === 'collateral-backed' && (
                <>
                  <p className="text-sm font-semibold text-slate-800">Class One Group Selling Agreement details</p>
                  <div className="space-y-2">
                    <Label htmlFor="buyer-name" className="text-sm font-medium text-slate-700">Seller name</Label>
                    <Input id="buyer-name" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Enter seller's full name" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="seller-phone" className="text-sm font-medium text-slate-700">Seller phone number</Label>
                    <Input id="seller-phone" type="tel" value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} placeholder="Seller's phone number" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sale-date" className="text-sm font-medium text-slate-700">Agreement date</Label>
                    <Input id="sale-date" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="loan-collateral" className="text-sm font-medium text-slate-700">Property sold</Label>
                    <Textarea id="loan-collateral" value={collateral} onChange={(e) => setCollateral(e.target.value)} placeholder="e.g. Laptop, phone, motorcycle, TV" required rows={2} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="property-description" className="text-sm font-medium text-slate-700">Property description</Label>
                    <Textarea id="property-description" value={propertyDescription} onChange={(e) => setPropertyDescription(e.target.value)} placeholder="Describe the property, condition, model, or identifying details" required rows={3} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="loan-amount" className="text-sm font-medium text-slate-700">Agreed Price (UGX)</Label>
                    <Input id="loan-amount" type="number" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} placeholder="e.g. 100000" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payment-status" className="text-sm font-medium text-slate-700">Payment status</Label>
                    <select id="payment-status" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      <option value="paid">Buyer has paid the full amount</option>
                      <option value="will_pay">Buyer will pay the full amount as agreed</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="handover-status" className="text-sm font-medium text-slate-700">Property handover</Label>
                    <select id="handover-status" value={handoverStatus} onChange={(e) => setHandoverStatus(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      <option value="handed_over">Seller has handed over the property</option>
                      <option value="will_hand_over">Seller will hand over the property</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="collateral-images" className="text-sm font-medium text-slate-700">Security / Pledged Property photos</Label>
                    <Input
                      id="collateral-images"
                      type="file"
                      accept="image/*"
                      multiple
                      required
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setCollateralImages(files);
                        setCollateralImagePreviews([]);
                        if (!files.length) return;
                        const readers = files.map((file) => new Promise((resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result || ''));
                          reader.onerror = reject;
                          reader.readAsDataURL(file);
                        }));
                        Promise.all(readers).then(setCollateralImagePreviews).catch(() => {
                          setCollateralImages([]);
                          toast.error('Could not preview the selected property photos');
                        });
                      }}
                    />
                    {collateralImagePreviews.length > 0 && (
                      <div className="mt-2 grid grid-cols-5 gap-2">
                        {collateralImagePreviews.map((src, index) => (
                          <img key={`${index}-${src.slice(0, 24)}`} src={src} alt={`Pledged property photo ${index + 1}`} className="h-24 w-full rounded object-cover" />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="witness-one" className="text-sm font-medium text-slate-700">Group witness 1 name (optional)</Label>
                    <Input id="witness-one" value={witnessOneName} onChange={(e) => setWitnessOneName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="witness-two" className="text-sm font-medium text-slate-700">Group witness 2 name (optional)</Label>
                    <Input id="witness-two" value={witnessTwoName} onChange={(e) => setWitnessTwoName(e.target.value)} />
                  </div>
                  <label className="flex items-start gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={membersConfirmed} onChange={(e) => setMembersConfirmed(e.target.checked)} required className="mt-1" />
                    <span>I confirm that the seller and buyer are members of Class One Savings Group.</span>
                  </label>
                </>
              )}
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <label htmlFor="shop-loan-terms-accepted" className="flex items-start gap-2 text-sm text-slate-700">
                  <input
                    id="shop-loan-terms-accepted"
                    type="checkbox"
                    checked={loanTermsAccepted}
                    onChange={(event) => setLoanTermsAccepted(event.target.checked)}
                    className="mt-1 accent-[#172B12]"
                  />
                  <span>I have read and agree to the loan terms and conditions.</span>
                </label>
                <Button type="button" variant="outline" className="w-full" onClick={() => handleDownloadLoanAgreement(false)}>
                  Download terms and conditions PDF
                </Button>
              </div>
            </form>
          )}
          </div>
          <div className="flex flex-col gap-3 pt-4 border-t border-[#E8EBE8]">
            {loanRequestSubmitted ? (
              <>
                <Button type="button" className="bg-[#172B12] text-white hover:bg-[#0f2409]" onClick={() => handleDownloadLoanAgreement(true)}>
                  {loanIsGuaranteed ? 'Download loan agreement PDF' : 'Download selling agreement PDF'}
                </Button>
                <Button type="button" variant="outline" onClick={() => handleDownloadLoanAgreement(false)}>
                  Download terms and conditions PDF
                </Button>
                <Button type="button" className="border border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => setQuickLoanOpen(false)}>
                  Close
                </Button>
              </>
            ) : (
              <Button type="submit" form="quick-loan-form" className="w-full bg-[#172B12] text-white hover:bg-[#0f2409]">Submit Request</Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={purchaseOpen} onOpenChange={setPurchaseOpen}>
        <DialogContent belowStickyNav className="sm:max-w-lg max-h-[80vh] overflow-y-auto flex flex-col">
          <DialogHeader>
            <DialogTitle>Purchase request</DialogTitle>
            <DialogDescription>Send your contact details so the seller can follow up.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePurchaseRequest} className="space-y-4 flex-1">
            <div className="text-sm text-[#4B5A45]">
              <p className="font-semibold text-[#172B12]">Product</p>
              {purchaseProduct?.image_url ? (
                <img
                  src={getImageUrl(purchaseProduct.image_url)}
                  alt={purchaseProduct.title}
                  className="h-40 w-full object-cover rounded-lg mb-2"
                />
              ) : null}
              <p>{purchaseProduct?.title}</p>
              <p className="text-xs text-[#6B7C61]">Seller: {purchaseProduct?.sellerName}</p>
              <p className="text-xs font-semibold text-[#2B6F38]">UGX {Number(purchaseProduct?.price || 0).toLocaleString()}</p>
            </div>
            <CheckoutAccountChoice
              mode={purchaseCheckoutMode}
              onModeChange={handlePurchaseCheckoutModeChange}
              isAuthenticated={isAuthenticated}
              onAccountRequired={() => handleAccountCheckout('purchase-account', purchaseProduct?.id)}
            />
            {purchaseCheckoutMode === 'account' && isAuthenticated && (
              <p className="text-xs text-[#5C665D]">Buying as {user?.name || user?.email}. This order will appear in your account.</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="purchase-name" className="text-sm font-medium text-slate-700">Your name</Label>
              <Input id="purchase-name" value={purchaseName} onChange={(event) => setPurchaseName(event.target.value)} placeholder="Your name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchase-email" className="text-sm font-medium text-slate-700">Email</Label>
              <Input id="purchase-email" value={purchaseEmail} onChange={(event) => setPurchaseEmail(event.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchase-phone" className="text-sm font-medium text-slate-700">Phone number</Label>
              <Input id="purchase-phone" value={purchasePhone} onChange={(event) => setPurchasePhone(event.target.value)} placeholder="e.g. 0771 234567" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchase-note" className="text-sm font-medium text-slate-700">Message</Label>
              <Textarea id="purchase-note" value={purchaseNote} onChange={(event) => setPurchaseNote(event.target.value)} placeholder="Write a short message to the seller" rows={4} />
            </div>
<Button type="submit" className="bg-[#172B12] text-white hover:bg-[#0f2409]">
               {orderSubmitting ? 'Sending request...' : 'Send purchase request'}
             </Button>
           </form>
         </DialogContent>
       </Dialog>

       <Dialog open={cartOpen} onOpenChange={setCartOpen}>
         <DialogContent belowStickyNav className="sm:max-w-lg max-h-[80vh] overflow-y-auto flex flex-col">
          <DialogHeader>
            <DialogTitle>Shopping Cart</DialogTitle>
            <DialogDescription>Review your cart and checkout. Orders will be sent to each seller separately.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 flex-1">
            {cart.length === 0 ? (
              <p className="text-sm text-[#4B5A45]">Your cart is empty. Add products to get started.</p>
            ) : (
              <>
                <div className="space-y-4">
                  {Object.entries(getCartItemsBySeller()).map(([seller, items]) => (
                    <div key={seller} className="rounded-lg border border-slate-200 p-3">
                      <p className="text-sm font-semibold text-[#172B12]">Seller: {seller}</p>
                      <p className="text-xs text-[#6B7C61] mb-2">Total: UGX {items.reduce((sum, item) => sum + Number(item.product?.price || 0) * item.quantity, 0).toLocaleString()}</p>
                      {items.map(item => (
                        <div key={item.productId} className="flex items-center justify-between py-2 border-t border-slate-100">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-[#172B12]">{item.product?.title || 'Product'}</p>
                            <p className="text-xs text-[#4B5A45]">UGX {Number(item.product?.price || 0).toLocaleString()} x {item.quantity}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                              className="px-2 py-1 text-xs border border-slate-300 rounded"
                            >-</button>
                            <span className="text-xs px-2">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                              className="px-2 py-1 text-xs border border-slate-300 rounded"
                            >+</button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.productId)}
                              className="ml-2 text-xs text-red-600 hover:text-red-800"
                            >Remove</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-200 pt-4">
                  <p className="text-lg font-semibold text-[#172B12]">Grand Total: UGX {getCartTotal().toLocaleString()}</p>
                </div>
                <CheckoutAccountChoice
                  mode={cartCheckoutMode}
                  onModeChange={handleCartCheckoutModeChange}
                  isAuthenticated={isAuthenticated}
                  onAccountRequired={() => handleAccountCheckout('cart-account')}
                />
                {cartCheckoutMode === 'account' && isAuthenticated && (
                  <p className="text-xs text-[#5C665D]">Buying as {user?.name || user?.email}. These orders will appear in your account.</p>
                )}
                <div className="space-y-2">
                  <Label htmlFor="cart-name" className="text-sm font-medium text-slate-700">Your name</Label>
                  <Input id="cart-name" value={cartBuyerName} onChange={(event) => setCartBuyerName(event.target.value)} placeholder="Your name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cart-email" className="text-sm font-medium text-slate-700">Email</Label>
                  <Input id="cart-email" value={cartBuyerEmail} onChange={(event) => setCartBuyerEmail(event.target.value)} placeholder="you@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cart-phone" className="text-sm font-medium text-slate-700">Phone number</Label>
                  <Input id="cart-phone" value={cartBuyerPhone} onChange={(event) => setCartBuyerPhone(event.target.value)} placeholder="e.g. 0771 234567" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cart-note" className="text-sm font-medium text-slate-700">Message to sellers</Label>
                  <Textarea id="cart-note" value={cartBuyerNote} onChange={(event) => setCartBuyerNote(event.target.value)} placeholder="Write a message to all sellers" rows={3} />
                </div>
                <Button onClick={handleCartCheckout} className="bg-[#172B12] text-white hover:bg-[#0f2409]" disabled={orderSubmitting || cart.length === 0}>
                  {orderSubmitting ? 'Sending requests...' : `Send ${cart.length} order(s)`}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {isSeller && (
        <div className="max-w-7xl mx-auto mt-8 space-y-4">
          <Card className="bg-white border border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">My Incoming Orders</CardTitle>
              <CardDescription>Purchase requests for products you are selling.</CardDescription>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <p className="text-sm text-[#4B5A45] py-4">No incoming orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => (
                    <div key={order.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-[#172B12]">{order.buyerName || 'A buyer'}</p>
                          <p className="text-xs text-[#4B5A45]">{new Date(order.created_at).toLocaleString()}</p>
                        </div>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${order.status === 'approved' ? 'bg-[#DEF2DD] text-[#2C5530]' : order.status === 'rejected' ? 'bg-[#FBD7D4] text-[#D05A49]' : 'bg-[#FEF6E8] text-[#C57A17]'}`}>
                          {order.status === 'pending' ? 'Pending' : order.status === 'approved' ? 'Approved' : 'Rejected'}
                        </span>
                      </div>
                      <p className="text-sm text-[#4B5A45] mt-2">Total: UGX {Number(order.total || 0).toLocaleString()}</p>
                      {order.note && <p className="text-xs text-[#4B5A45] mt-1">Note: {order.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ShopPage;
