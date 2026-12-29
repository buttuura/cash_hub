import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import AppBackButton from '../components/AppBackButton';
import { prepareImageForUpload } from '../utils/productImage';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  Dialog,
  DialogContent as BaseDialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '../components/ui/tooltip';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Users,
  PiggyBank,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  LogOut,
  Menu,
  X,
  Shield,
  Crown,
  AlertTriangle,
  Calendar,
  Percent,
  UserCheck,
  User,
  DoorOpen,
  DollarSign,
  Receipt,
  Trash2,
  BarChart3,
  MessageCircle,
  ShoppingCart,
  Copy,
  Check,
  Store,
  Settings,
  Package,
  Image as ImageIcon,
  ImagePlus,
  Search,
  ChevronDown,
  Sparkles,
  Lightbulb,
  Rocket,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import {
  exportDepositsPDF,
  exportLoansPDF,
  exportWithdrawalsPDF,
  exportPettyCashPDF,
  exportFullGroupReportPDF,
  exportOrderReceiptPDF,
} from '../utils/pdfExport';
import { FileDown } from 'lucide-react';
import { resolveImageUrl } from '../lib/utils';
import { getLoanDisplayBalance } from '../utils/loanDisplay';
import { buildWhatsAppUrl as buildNormalizedWhatsAppUrl } from '../utils/whatsapp';
import { SellProductsCard } from '../components/AddProductDialog';
import AdminTableFloatingScrollbar from '../components/AdminTableFloatingScrollbar';
import VerifiedMemberName from '../components/VerifiedMemberName';
import { API_URL } from '../lib/api';
import { registerRefreshHandler } from '../lib/refreshBus';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

const DialogContent = (props) => <BaseDialogContent belowStickyNav {...props} />;

const formatCurrency = (amount) => {
  return `UGX ${Number(amount || 0).toLocaleString()}`;
};

const getRoleLabel = (role) => {
  if (role === 'super_admin' || role === 'treasurer') return 'Treasurer';
  if (role === 'admin') return 'Admin';
  return 'Member';
};

const PRODUCT_CATEGORIES = [
  { value: 'food', label: 'Food' },
  { value: 'construction-materials', label: 'Construction Materials' },
  { value: 'graphic-material', label: 'Graphic Material' },
  { value: 'electronics', label: 'Electronics' },
];

const PROJECT_CARD_STYLES = [
  {
    card: 'border-[#92B28A] bg-[#D5E6CE] shadow-[0_10px_30px_-18px_rgba(44,85,48,0.45)]',
    darkCard: 'dark:border-[#425B45] dark:bg-[#202C23]',
    header: 'from-[#E7F3DE] via-[#F4FAEE] to-[#DCEED5]',
    darkHeader: 'dark:from-[#263B2B] dark:via-[#2B3D2D] dark:to-[#26372A]',
    accent: 'bg-[#2C5530] text-white',
    darkAccent: 'dark:bg-[#496D4D] dark:text-[#F1F8F1]',
    eyebrow: 'text-[#347242]',
    icon: Sparkles,
    label: 'Fresh idea',
  },
  {
    card: 'border-[#C88D76] bg-[#EBC9B8] shadow-[0_10px_30px_-18px_rgba(176,91,64,0.5)]',
    darkCard: 'dark:border-[#65483E] dark:bg-[#302521]',
    header: 'from-[#F9E3D6] via-[#FFF5EE] to-[#F3D2C3]',
    darkHeader: 'dark:from-[#432E28] dark:via-[#49332B] dark:to-[#3B2924]',
    accent: 'bg-[#B05B40] text-white',
    darkAccent: 'dark:bg-[#80513F] dark:text-[#FFF4ED]',
    eyebrow: 'text-[#A34E36]',
    icon: Lightbulb,
    label: 'Member spotlight',
  },
  {
    card: 'border-[#A99B78] bg-[#DCD4B9] shadow-[0_10px_30px_-18px_rgba(31,35,31,0.45)]',
    darkCard: 'dark:border-[#5E5845] dark:bg-[#2D2B24]',
    header: 'from-[#E9E6D9] via-[#F8F5E9] to-[#DCD5BF]',
    darkHeader: 'dark:from-[#39372D] dark:via-[#403C30] dark:to-[#353329]',
    accent: 'bg-[#8B6B2E] text-white',
    darkAccent: 'dark:bg-[#705C36] dark:text-[#FFF7E7]',
    eyebrow: 'text-[#806126]',
    icon: Rocket,
    label: 'Big ambition',
  },
];

const getProjectStyle = (project) => {
  const identity = String(project.id || `${project.title}-${project.created_at || ''}`);
  const styleIndex = Array.from(identity).reduce((total, character) => total + character.charCodeAt(0), 0) % PROJECT_CARD_STYLES.length;
  return PROJECT_CARD_STYLES[styleIndex];
};

// Build a wa.me link that opens WhatsApp (Messenger or Business) with pre-typed text.
// Uganda numbers: replace a leading 0 with +256 so the message can be delivered correctly.
const buildWhatsAppUrl = (phone, message) => {
  if (!phone) return null;
  return buildNormalizedWhatsAppUrl(phone, message);
};

const CONTACT_ADMIN_PHONE = '+256776944322';
const DASHBOARD_CACHE_PREFIX = 'cashhub-dashboard-cache:';

const getDashboardCacheKey = (userId) => `${DASHBOARD_CACHE_PREFIX}${userId}`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout, getAuthHeaders, isAdmin, isTreasurer, isPremium, isSeller, refreshUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [rules, setRules] = useState(null);
  const [financials, setFinancials] = useState(null);
  const [interestDistributions, setInterestDistributions] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [depositMonthFilter, setDepositMonthFilter] = useState('all');
  const [selectedFinancialDeposits, setSelectedFinancialDeposits] = useState(new Set());
  const [selectedFinancialLoans, setSelectedFinancialLoans] = useState(new Set());
  const [selectedFinancialWithdrawals, setSelectedFinancialWithdrawals] = useState(new Set());
  const [selectedFinancialPettyCash, setSelectedFinancialPettyCash] = useState(new Set());
  const [loans, setLoans] = useState([]);
  const [loanMonthFilter, setLoanMonthFilter] = useState('all');
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalMonthFilter, setWithdrawalMonthFilter] = useState('all');
  const [countdownNow, setCountdownNow] = useState(Date.now());
  const [pettyCashMonthFilter, setPettyCashMonthFilter] = useState('all');
  const [quickLoans, setQuickLoans] = useState([]);
  const [userQuickLoans, setUserQuickLoans] = useState([]);
  const [members, setMembers] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [accountBalanceVisible, setAccountBalanceVisible] = useState(false);
  const [activeAdminPage, setActiveAdminPage] = useState('admin-panel');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreMenuOpen, setMobileMoreMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedMemberCode, setCopiedMemberCode] = useState(false);
  const [activeFinancialTab, setActiveFinancialTab] = useState('overview');
  const [projects, setProjects] = useState([]);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectCategory, setProjectCategory] = useState('');
  const [projectCommentText, setProjectCommentText] = useState({});
  const [projectCommentSubmitting, setProjectCommentSubmitting] = useState({});
  const [projectRatingSubmitting, setProjectRatingSubmitting] = useState({});

  // Form states
  const [depositAmount, setDepositAmount] = useState('500');
  const [depositType, setDepositType] = useState('savings');
  const [depositTargetUserId, setDepositTargetUserId] = useState(null);
  const [depositDescription, setDepositDescription] = useState('');
  const [depositDeductLateFee, setDepositDeductLateFee] = useState(false);
  const [depositSavingsMonths, setDepositSavingsMonths] = useState(1);
  const [loanAmount, setLoanAmount] = useState('');
  const [loanGuarantor, setLoanGuarantor] = useState('');
  const [loanReason, setLoanReason] = useState('');
  const [adminLoanDialogOpenMemberId, setAdminLoanDialogOpenMemberId] = useState(null);
  const [adminLoanAmount, setAdminLoanAmount] = useState('');
  const [adminLoanGuarantor, setAdminLoanGuarantor] = useState('no_guarantor');
  const [adminLoanReason, setAdminLoanReason] = useState('');
  const [memberPeriodStartDate, setMemberPeriodStartDate] = useState('');
  const [memberPeriodEndDate, setMemberPeriodEndDate] = useState('');
  const [memberFinancialPeriodSaving, setMemberFinancialPeriodSaving] = useState(false);
  const [repayLoanId, setRepayLoanId] = useState('');
  const [loanRepaymentAmount, setLoanRepaymentAmount] = useState('');
  const [pettyCashAmount, setPettyCashAmount] = useState('');
  const [pettyCashDescription, setPettyCashDescription] = useState('');
  const [pettyCashCategory, setPettyCashCategory] = useState('general');
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [withdrawalType, setWithdrawalType] = useState('savings');
  const [withdrawalReason, setWithdrawalReason] = useState('');
  const [myProducts, setMyProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [remindingOrderId, setRemindingOrderId] = useState(null);
  const [expandedProducts, setExpandedProducts] = useState(new Set());
  const sellerInitialTabSet = useRef(false);

  // Dialog states
  const [depositDialogOpen, setDepositDialogOpen] = useState(false);
  const [depositPaymentChoiceOpen, setDepositPaymentChoiceOpen] = useState(false);
  const [depositPhoneInstructionsOpen, setDepositPhoneInstructionsOpen] = useState(false);
  const [loanDialogOpen, setLoanDialogOpen] = useState(false);
  const [adminLoanDialogOpen, setAdminLoanDialogOpen] = useState(false);
  const [withdrawalDialogOpen, setWithdrawalDialogOpen] = useState(false);
  const [pettyCashDialogOpen, setPettyCashDialogOpen] = useState(false);
  const [notifyGuarantorDialog, setNotifyGuarantorDialog] = useState(null);
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementHistory, setAnnouncementHistory] = useState([]);
  const [currentAnnouncement, setCurrentAnnouncement] = useState({ message: '', author: '', updated_at: null });
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [shopHeroPosters, setShopHeroPosters] = useState([{ image_url: '/hero_bg_img.jpeg', eyebrow: '', title: '', description: '' }]);
  const [shopHeroPosterDrafts, setShopHeroPosterDrafts] = useState([]);
  const [shopHeroPosterUploading, setShopHeroPosterUploading] = useState(false);
  const [shopHeroPosterDeletingUrl, setShopHeroPosterDeletingUrl] = useState(null);
  const [showWhatsAppGroupButton, setShowWhatsAppGroupButton] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);
  const shopHeroPosterInputRef = useRef(null);
  const dashboardNavRef = useRef(null);
  const [guarantorLoanPopupDismissed, setGuarantorLoanPopupDismissed] = useState(false);

  useLayoutEffect(() => {
    const nav = dashboardNavRef.current;
    if (!nav) return undefined;

    const updateNavBottom = () => {
      document.documentElement.style.setProperty(
        '--dashboard-nav-bottom',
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
      document.documentElement.style.removeProperty('--dashboard-nav-bottom');
    };
  }, []);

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
          setShopHeroPosters(posters.length
            ? posters
            : [{ image_url: response.data?.image_url || '/hero_bg_img.jpeg', eyebrow: '', title: '', description: '' }]);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const popupAnnouncements = [
    ...(currentAnnouncement.message ? [{
      id: currentAnnouncement.updated_at ? `current-${currentAnnouncement.updated_at}` : 'current',
      message: currentAnnouncement.message,
      author: currentAnnouncement.author,
      updated_at: currentAnnouncement.updated_at,
    }] : []),
    ...announcementHistory.filter((item) => {
      if (!item?.message) return false;
      if (!currentAnnouncement.message) return true;
      return !(item.message === currentAnnouncement.message && item.author === currentAnnouncement.author);
    })
  ].slice(0, 4);

  const fetchData = useCallback(async () => {
    const now = Date.now();
    if (fetchData._cache && (now - fetchData._cache.ts < 15000)) {
      setDataLoading(false);
      return;
    }
    setDataLoading(true);
    try {
      const headers = getAuthHeaders();
      fetchData._cache = null;
      const sellerAccount = user?.role === 'seller' || String(user?.membership_type || '').toLowerCase() === 'seller';
      const [statsRes, rulesRes, financialsRes, depositsRes, loansRes, withdrawalsRes, membersRes, ordersRes, interestDistributionsRes] = await Promise.all([
        axios.get(`${API_URL}/api/stats/group`, { headers }),
        axios.get(`${API_URL}/api/stats/rules`, { headers }),
        axios.get(`${API_URL}/api/stats/financial`, { headers }),
        axios.get(`${API_URL}/api/deposits`, { headers }),
        axios.get(`${API_URL}/api/loans`, { headers }),
        axios.get(`${API_URL}/api/withdrawals`, { headers }),
        axios.get(`${API_URL}/api/members`, { headers }),
        axios.get(`${API_URL}/api/orders`, { headers }),
        sellerAccount
          ? Promise.resolve({ data: [] })
          : axios.get(`${API_URL}/api/stats/interest-distributions`, { headers }),
      ]);
      setStats(statsRes.data);
      setRules(rulesRes.data);
      setFinancials(financialsRes.data);
      setDeposits(depositsRes.data);
      setLoans(loansRes.data);
      setWithdrawals(withdrawalsRes.data);
      setMembers(membersRes.data);
      setOrders(ordersRes.data);
      setInterestDistributions(Array.isArray(interestDistributionsRes.data) ? interestDistributionsRes.data : []);

      let cachedQuickLoans = [];
      let cachedUserQuickLoans = [];
      if (isAdmin || isTreasurer) {
        try {
          const quickLoansRes = await axios.get(`${API_URL}/api/quick-loans`, { headers });
          setQuickLoans(quickLoansRes.data);
          cachedQuickLoans = quickLoansRes.data;
        } catch (loanErr) {
          console.warn('Failed to load quick loan requests:', loanErr);
          setQuickLoans([]);
        }
      } else {
        try {
          const userQuickLoansRes = await axios.get(`${API_URL}/api/quick-loans/my`, { headers });
          cachedUserQuickLoans = Array.isArray(userQuickLoansRes.data) ? userQuickLoansRes.data : [];
          setUserQuickLoans(cachedUserQuickLoans);
        } catch (userQuickErr) {
          console.warn('Failed to load user quick loans:', userQuickErr);
          setUserQuickLoans([]);
        }
      }
      if (user?.id) {
        try {
          localStorage.setItem(getDashboardCacheKey(user.id), JSON.stringify({
            savedAt: new Date().toISOString(),
            stats: statsRes.data,
            rules: rulesRes.data,
            financials: financialsRes.data,
            deposits: depositsRes.data,
            loans: loansRes.data,
            withdrawals: withdrawalsRes.data,
            members: membersRes.data,
            orders: ordersRes.data,
            interestDistributions: interestDistributionsRes.data,
            quickLoans: cachedQuickLoans,
            userQuickLoans: cachedUserQuickLoans,
          }));
        } catch (cacheError) {
          console.warn('Unable to save dashboard data locally:', cacheError);
        }
      }
      fetchData._cache = { ts: now };

      try {
        const [announcementRes, historyRes] = await Promise.all([
          axios.get(`${API_URL}/api/announcements/current`, { headers }),
          axios.get(`${API_URL}/api/admin/announcements/history`, { headers }).catch(() => ({ data: [] })),
        ]);
        setCurrentAnnouncement({
          message: announcementRes.data?.message || '',
          author: announcementRes.data?.author || '',
          updated_at: announcementRes.data?.updated_at || null,
        });
        setAnnouncementHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
        const announcementKey = announcementRes.data?.updated_at || announcementRes.data?.message || '';
        const dismissedKey = `cashhub-announcement-dismissed:${user?.id || 'guest'}:${announcementKey}`;
        setAnnouncementDismissed(Boolean(announcementKey && localStorage.getItem(dismissedKey) === 'true'));
      } catch (announcementErr) {
        console.warn('Failed to load announcement:', announcementErr);
        setCurrentAnnouncement({ message: '', author: '', updated_at: null });
        setAnnouncementHistory([]);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        toast.error('Your session expired. Please sign in again.');
      } else if (!err?.response) {
        toast.error('Could not reach the server. Check your internet connection and pull down to retry.');
      } else {
        toast.error(`Could not load data (server error ${status}).`);
      }
    } finally {
      setDataLoading(false);
    }
  }, [getAuthHeaders, isAdmin, isTreasurer, user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    try {
      const cached = JSON.parse(localStorage.getItem(getDashboardCacheKey(user.id)) || 'null');
      if (!cached || typeof cached !== 'object') return;

      if (cached.stats) setStats(cached.stats);
      if (cached.rules) setRules(cached.rules);
      if (cached.financials) setFinancials(cached.financials);
      if (Array.isArray(cached.deposits)) setDeposits(cached.deposits);
      if (Array.isArray(cached.loans)) setLoans(cached.loans);
      if (Array.isArray(cached.withdrawals)) setWithdrawals(cached.withdrawals);
      if (Array.isArray(cached.members)) setMembers(cached.members);
      if (Array.isArray(cached.interestDistributions)) setInterestDistributions(cached.interestDistributions);
      if (Array.isArray(cached.orders)) {
        setOrders(cached.orders.filter((order) => (
          String(order.buyerId || order.buyer_id || order.created_by || '') === String(user.id)
          || String(order.seller_id || '') === String(user.id)
        )));
      }
      if (Array.isArray(cached.quickLoans)) setQuickLoans(cached.quickLoans);
      if (Array.isArray(cached.userQuickLoans)) setUserQuickLoans(cached.userQuickLoans);
    } catch (cacheError) {
      console.warn('Unable to load cached dashboard data:', cacheError);
    }
  }, [user?.id]);

  const fetchMyProducts = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/products/me`, {
        headers: getAuthHeaders(),
      });
      const payload = response.data;
      if (Array.isArray(payload)) {
        setMyProducts(payload);
      } else if (Array.isArray(payload?.products)) {
        setMyProducts(payload.products);
      } else {
        console.warn('Unexpected user products payload, defaulting to empty array:', payload);
        setMyProducts([]);
      }
    } catch (err) {
      console.warn('Unable to load user products:', err);
      setMyProducts([]);
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        toast.error('Your session expired. Please sign in again.');
      } else if (!err?.response) {
        toast.error('Could not reach the server. Pull down to retry.');
      }
    }
  }, [getAuthHeaders]);

  const fetchProjects = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/projects`, {
        headers: getAuthHeaders(),
      });
      setProjects(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.warn('Unable to load projects:', err);
      setProjects([]);
    }
  }, [getAuthHeaders]);

  const getImageUrl = (imageUrl) => {
    return resolveImageUrl(imageUrl, API_URL);
  };

  const formatServerError = (err, defaultMsg = 'Server error') => {
    const detail = err?.response?.data?.detail;
    if (!detail) return defaultMsg;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.map((d) => (typeof d === 'string' ? d : JSON.stringify(d))).join(', ');
    try {
      return JSON.stringify(detail);
    } catch (e) {
      return String(detail);
    }
  };

  const getProductById = (productId) => {
    if (!productId || !Array.isArray(myProducts)) return null;
    return myProducts.find(p => p.id === productId);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectTitle.trim()) {
      toast.error('Project title is required');
      return;
    }
    try {
      const response = await axios.post(
        `${API_URL}/api/projects`,
        {
          title: projectTitle.trim(),
          description: projectDescription.trim(),
          category: projectCategory.trim() || undefined,
        },
        { headers: getAuthHeaders() }
      );
      const createdProject = response.data;
      toast.success('Project submitted successfully');
      setProjectTitle('');
      setProjectDescription('');
      setProjectCategory('');
      setProjects((prev) => [
        {
          ...createdProject,
          comments: createdProject.comments || [],
          rating_count: createdProject.rating_count || 0,
          average_rating: createdProject.average_rating || 0,
        },
        ...prev,
      ]);
      await fetchProjects();
    } catch (err) {
      console.error('Failed to create project:', err);
      toast.error(err.response?.data?.detail || 'Failed to submit project');
    }
  };

  const handleSubmitProjectComment = async (projectId) => {
    if (projectCommentSubmitting[projectId]) return;
    const comment = String(projectCommentText[projectId] || '').trim();
    if (!comment) {
      toast.error('Please enter a comment');
      return;
    }
    try {
      setProjectCommentSubmitting((prev) => ({ ...prev, [projectId]: true }));
      const response = await axios.post(
        `${API_URL}/api/projects/${projectId}/comments`,
        { comment },
        { headers: getAuthHeaders() }
      );
      const newComment = response.data;
      toast.success('Comment added');
      setProjectCommentText((prev) => ({ ...prev, [projectId]: '' }));
      setProjects((prev) =>
        prev.map((project) =>
          project.id === projectId
            ? { ...project, comments: [newComment, ...(project.comments || [])] }
            : project
        )
      );
      await fetchProjects();
    } catch (err) {
      console.error('Failed to submit comment:', err);
      toast.error(err.response?.data?.detail || 'Failed to add comment');
    } finally {
      setProjectCommentSubmitting((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const handleDeleteProjectComment = async (projectId, commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      await axios.delete(
        `${API_URL}/api/projects/${projectId}/comments/${commentId}`,
        { headers: getAuthHeaders() }
      );
      toast.success('Comment deleted');
      setProjects((prev) =>
        prev.map((project) =>
          project.id === projectId
            ? { ...project, comments: (project.comments || []).filter((comment) => comment.id !== commentId) }
            : project
        )
      );
    } catch (err) {
      console.error('Failed to delete comment:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete comment');
    }
  };

  const handleRateProject = async (projectId, rating) => {
    if (projectRatingSubmitting[projectId]) return;
    try {
      setProjectRatingSubmitting((prev) => ({ ...prev, [projectId]: true }));
      await axios.post(
        `${API_URL}/api/projects/${projectId}/ratings`,
        { rating },
        { headers: getAuthHeaders() }
      );
      toast.success('Rating submitted');
      fetchProjects();
    } catch (err) {
      console.error('Failed to rate project:', err);
      toast.error(err.response?.data?.detail || 'Failed to submit rating');
    } finally {
      setProjectRatingSubmitting((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await axios.delete(`${API_URL}/api/projects/${projectId}`, { headers: getAuthHeaders() });
      toast.success('Project deleted');
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete project');
    }
  };

  const sellerOrders = user?.id
    ? orders.filter((order) => (
      String(order.seller_id || '') === String(user.id)
      || (
        !order.seller_id
        && (order.sellerName || '').trim().toLowerCase() === (user.name || '').trim().toLowerCase()
      )
    ))
    : [];
  const buyerOrders = orders.filter((order) =>
    String(order.buyerId || order.buyer_id || order.created_by || '') === String(user?.id || '')
  );
  const activeWithdrawalNotice = withdrawals.find((withdrawal) => (
    withdrawal.user_id === user?.id
    && withdrawal.withdrawal_type === 'leaving_group'
    && withdrawal.status === 'waiting_period'
  ));

  const pendingOrdersCount = sellerOrders?.filter((o) => o.status === 'pending').length || 0;
  const isSellerMember = Boolean(isSeller || String(user?.membership_type || '').toLowerCase() === 'seller');

  // Product approval state. Sellers list products but an admin must approve
  // them before they appear on the shop page.
  const normalizeProductStatus = (product) => {
    const raw = String(product?.status || product?.approval_status || '').toLowerCase();
    if (['approved', 'active', 'live', 'published'].includes(raw)) return 'approved';
    if (['rejected', 'declined', 'cancelled'].includes(raw)) return 'rejected';
    if (['cancelled', 'canceled', 'withdrawn'].includes(raw)) return 'cancelled';
    if (['pending', 'pending_approval', 'awaiting', 'review'].includes(raw)) return 'pending';
    // A product with no explicit status is treated as pending approval.
    return 'pending';
  };

  const productStatuses = myProducts.map((p) => ({
    ...p,
    _status: normalizeProductStatus(p),
  }));
  const approvedProducts = productStatuses.filter((p) => p._status === 'approved');
  const pendingProducts = productStatuses.filter((p) => p._status === 'pending');
  const rejectedProducts = productStatuses.filter((p) => p._status === 'rejected');
  const cancelledProducts = productStatuses.filter((p) => p._status === 'cancelled');
  const userSlotCount = user?.max_guarantees || rules?.max_guarantees_per_member || 2;
  const userMaxLoan = (rules?.max_loan_amount || 0) * userSlotCount;
  const adminMemberForLoan = members.find((m) => m.id === adminLoanDialogOpenMemberId);
  const adminMemberSlotCount = adminMemberForLoan?.max_guarantees || rules?.max_guarantees_per_member || 2;
  const adminMemberMaxLoan = (rules?.max_loan_amount || 0) * adminMemberSlotCount;

  const handleSellerRestriction = useCallback((action = 'this feature') => {
    const message = `Hello admin, I need help with my seller account access. I was trying to use the ${action} feature and need assistance.`;
    const url = buildWhatsAppUrl(CONTACT_ADMIN_PHONE, message);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    toast.error('Seller accounts can only use Overview and Orders. Please contact the admin on WhatsApp for other access.');
  }, []);

useEffect(() => {
    fetchData();
   }, [fetchData]);

    useEffect(() => {
      return registerRefreshHandler(async () => {
        fetchData._cache = null;
        await Promise.all([
          fetchData(),
          fetchMyProducts(),
          fetchProjects(),
          refreshUser(),
        ]);
      });
    }, [fetchData, fetchMyProducts, fetchProjects, refreshUser]);

     useEffect(() => {
      const handler = () => {
        fetchData._cache = null;
        fetchData();
      };
      window.addEventListener('new-order-received', handler);
      return () => window.removeEventListener('new-order-received', handler);
    }, [fetchData]);

  useEffect(() => {
    if (activeTab === 'marketplace' || (isSellerMember && activeTab === 'overview')) {
      fetchMyProducts();
    }
  }, [activeTab, fetchMyProducts, isSellerMember]);

  useEffect(() => {
    if (activeTab === 'projects') {
      fetchProjects();
    }
  }, [activeTab, fetchProjects]);

  useEffect(() => {
    if (rules?.member_financial_period_start) {
      setMemberPeriodStartDate(rules.member_financial_period_start);
    }
    if (rules?.member_financial_period_end) {
      setMemberPeriodEndDate(rules.member_financial_period_end);
    }
  }, [rules?.member_financial_period_start, rules?.member_financial_period_end]);

  useEffect(() => {
    sellerInitialTabSet.current = false;
  }, [user?.name]);

  useEffect(() => {
    if (isSellerMember && !sellerInitialTabSet.current) {
      setActiveTab('overview');
      sellerInitialTabSet.current = true;
    }
  }, [isSellerMember]);

  useEffect(() => {
    if (isSellerMember && !['overview', 'marketplace'].includes(activeTab)) {
      setActiveTab('marketplace');
    }
  }, [activeTab, isSellerMember]);

  const stopOrderNotificationSound = useCallback(() => {
    window.dispatchEvent(new Event('stop-order-notification-sound'));
  }, []);

  const handleOrderStatusChange = async (orderId, status) => {
    try {
      await axios.patch(`${API_URL}/api/orders/${orderId}/status`, {
        status,
        notes: '',
      }, {
        headers: getAuthHeaders(),
      });
      stopOrderNotificationSound();
      const statusUpdatedAt = new Date().toISOString();
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? {
            ...order,
            status,
            shipped: status === 'shipped' || status === 'delivered' || order.shipped,
            delivered: status === 'delivered' || order.delivered,
            status_updated_at: statusUpdatedAt,
            status_history: [
              ...(order.status_history || []),
              { status, updated_at: statusUpdatedAt },
            ],
          } : order
        )
      );
      toast.success(`Order marked ${status.replace('_', ' ')}.`);
     } catch (err) {
      console.error('Failed to update order status:', err);
      toast.error(err.response?.data?.detail || 'Failed to update order status');
    }
  };

  const handleRemindSeller = async (orderId) => {
    setRemindingOrderId(orderId);
    try {
      await axios.post(`${API_URL}/api/orders/${orderId}/remind`, {}, {
        headers: getAuthHeaders(),
      });
      toast.success('Reminder sent to the seller.');
    } catch (err) {
      console.error('Failed to remind seller:', err);
      toast.error(err.response?.data?.detail || 'Failed to send reminder');
    } finally {
      setRemindingOrderId(null);
    }
  };

  const handleDeleteBuyerOrder = async (orderId) => {
    if (!window.confirm('Remove this delivered order from your order history?')) return;
    try {
      await axios.delete(`${API_URL}/api/orders/${orderId}`, {
        headers: getAuthHeaders(),
      });
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      toast.success('Delivered order removed from your history.');
    } catch (err) {
      console.error('Failed to delete delivered order:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete order');
    }
  };

  const handleDownloadOrderReceipt = async (order) => {
    try {
      await exportOrderReceiptPDF(order, user?.name, user?.phone, user?.email);
    } catch (err) {
      console.error('Failed to generate order receipt:', err);
      toast.error('Could not generate the order receipt. Please try again.');
    }
  };

  const handleNotifyBuyer = (order) => {
    stopOrderNotificationSound();
    const orderProducts = [];
    if (order.products && Array.isArray(order.products) && order.products.length > 0) {
      order.products.forEach((p) => {
        const known = getProductById(p.productId || p.id);
        orderProducts.push({
          title: p.title || known?.title || 'Product',
          price: p.price || known?.price || 0,
          quantity: p.quantity || 1,
        });
      });
    } else if (order.productId || order.productTitle) {
      const known = getProductById(order.productId);
      orderProducts.push({
        title: order.productTitle || known?.title || 'Product',
        price: order.productPrice || known?.price || 0,
        quantity: 1,
      });
    }
    const orderTotal = Number(order.total || orderProducts.reduce((sum, p) => sum + p.price * p.quantity, 0) || 0);
    const productList = orderProducts.map((p) => `• ${p.title} - UGX ${Number(p.price).toLocaleString()} × ${p.quantity}`).join('\n');
    const message = `Hello ${order.buyerName || 'there'},\n\nYour order #${order.id?.slice(-6).toUpperCase()} has been ${order.status === 'approved' ? 'approved and is being sent' : 'processed'} from our shop.\n\nOrder details:\n${productList}\n\nTotal: UGX ${orderTotal.toLocaleString()}\n\nThank you for your business!`;
    const url = buildWhatsAppUrl(order.buyerPhone, message);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      toast.error('Buyer phone number not available');
     }
   };

   const handleToggleProductDescription = (productId) => {
     setExpandedProducts((prev) => {
       const next = new Set(prev);
       if (next.has(productId)) {
         next.delete(productId);
       } else {
         next.add(productId);
       }
       return next;
     });
   };

   const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Delete this order? This action cannot be undone.')) return;
    stopOrderNotificationSound();
    try {
      await axios.delete(`${API_URL}/api/orders/${orderId}`, {
        headers: getAuthHeaders(),
      });
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      toast.success('Order deleted.');
    } catch (err) {
      console.error('Failed to delete order:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete order');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Delete this product? This action cannot be undone.')) return;
    try {
      await axios.delete(`${API_URL}/api/products/${productId}`, {
        headers: getAuthHeaders(),
      });
      setMyProducts((prev) => prev.filter((p) => p.id !== productId));
      toast.success('Product deleted.');
    } catch (err) {
      console.error('Failed to delete product:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete product');
    }
  };

  const handleToggleSoldOut = async (product) => {
    const newSoldOut = !product.sold_out;
    try {
      const res = await axios.patch(`${API_URL}/api/products/${product.id}`, {
        sold_out: newSoldOut,
      }, {
        headers: getAuthHeaders(),
      });
      setMyProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...res.data } : p)));
      toast.success(newSoldOut ? 'Marked as sold out.' : 'Marked as available.');
    } catch (err) {
      console.error('Failed to update product:', err);
      toast.error(err.response?.data?.detail || 'Failed to update product');
    }
  };

  // Calculate user's outstanding loan balance
  const userLoanBalance = loans
    .filter(loan => 
      loan.user_id === user?.id && 
      loan.status === 'approved' && 
      !loan.repaid
    )
    .reduce((total, loan) => {
      return total + Math.max(0, getLoanDisplayBalance(loan));
    }, 0);

  const missedAutoLoans = loans
    .filter((loan) =>
      loan.user_id === user?.id
      && loan.auto_created
      && loan.status === 'approved'
      && !loan.repaid
    )
    .sort((a, b) => String(a.month || a.created_at || '').localeCompare(String(b.month || b.created_at || '')));

  const userActiveLoanPrincipal = loans
    .filter(loan =>
      loan.user_id === user?.id &&
      ['pending_guarantor', 'pending_admin', 'approved'].includes(loan.status) &&
      !loan.repaid
    )
    .reduce((total, loan) => total + Math.max(0, Number(loan.amount) || 0), 0);

  const targetDepositMember = depositTargetUserId
    ? members.find((m) => m.id === depositTargetUserId)
    : null;
  const isDirectMemberDeposit = isTreasurer && activeTab === 'members' && Boolean(targetDepositMember);
  const targetMembershipType = targetDepositMember?.membership_type || user?.membership_type || 'ordinary';
  const targetDepositSlots = targetDepositMember?.max_guarantees ?? user?.max_guarantees ?? 1;
  const todayDayOfMonth = new Date().getDate();
  const premiumDailySavingsMin = todayDayOfMonth <= 10
    ? 55000
    : todayDayOfMonth <= 20
      ? 58000
      : 58000 * 1.03;
  const savingsMinAmount = targetMembershipType === 'premium' ? premiumDailySavingsMin * targetDepositSlots : 500;
  const savingsPlaceholder = targetMembershipType === 'premium' ? String(savingsMinAmount) : '500';

   const handleDeposit = async (e, { openPhoneAfterSubmit = false } = {}) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    try {
      const payload = {
        amount: parseFloat(depositAmount),
        deposit_type: depositType,
        description: depositDescription,
        deduct_late_fee: depositDeductLateFee,
        savings_months: targetMembershipType === 'premium' ? depositSavingsMonths : 1,
      };
      if (depositTargetUserId) {
        payload.target_user_id = depositTargetUserId;
      }
      await axios.post(
        `${API_URL}/api/deposits/request`,
        payload,
        { headers: getAuthHeaders() }
      );

      fetchData._cache = null;
      setDepositDialogOpen(false);
      setDepositPaymentChoiceOpen(false);
      setDepositTargetUserId(null);
      setDepositDeductLateFee(false);
      setDepositSavingsMonths(1);
      setDepositAmount(depositType === 'savings' ? String(savingsMinAmount) : '0');
      setDepositDescription('');
      setRepayLoanId('');
      setLoanRepaymentAmount('');
      fetchData();
      toast.success(depositTargetUserId ? 'Deposit recorded directly to member account' : 'Deposit submitted successfully');

      if (openPhoneAfterSubmit) {
        setDepositPhoneInstructionsOpen(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit deposit');
    }
  };

  const handleSaveAnnouncement = async () => {
    const cleanMessage = announcementText.trim();
    if (!cleanMessage) {
      toast.error('Announcement message is required');
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/api/admin/announcement`,
        { message: cleanMessage },
        { headers: getAuthHeaders() }
      );
      const savedMessage = response.data?.announcement?.value || cleanMessage;
      const savedAuthor = response.data?.announcement?.author || user?.name || 'Treasurer';
      const savedUpdatedAt = response.data?.announcement?.updated_at || new Date().toISOString();

      setCurrentAnnouncement({
        message: savedMessage,
        author: savedAuthor,
        updated_at: savedUpdatedAt,
      });
      setAnnouncementDismissed(false);
      const dismissedKey = `cashhub-announcement-dismissed:${user?.id || 'guest'}`;
      localStorage.removeItem(dismissedKey);
      setAnnouncementText('');
      toast.success('Announcement saved');
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save announcement');
    }
  };

  const handleSaveMemberFinancialPeriod = async (event) => {
    event.preventDefault();
    setMemberFinancialPeriodSaving(true);
    try {
      const response = await axios.put(
        `${API_URL}/api/admin/member-financial-period`,
        { start_date: memberPeriodStartDate, end_date: memberPeriodEndDate },
        { headers: getAuthHeaders() }
      );
      fetchData._cache = null;
      await fetchData();
      toast.success(response.data?.message || 'Savings and loan dates saved');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save savings and loan dates');
    } finally {
      setMemberFinancialPeriodSaving(false);
    }
  };

  const handleShopHeroPosterFilesSelected = (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    if (files.some((file) => !file.type.startsWith('image/'))) {
      toast.error('Choose an image file for the hero poster');
      input.value = '';
      return;
    }

    setShopHeroPosterDrafts(files.map((file) => ({ file, eyebrow: '', title: '', description: '' })));
  };

  const updateShopHeroPosterDraft = (index, updates) => {
    setShopHeroPosterDrafts((drafts) => drafts.map((draft, draftIndex) => (
      draftIndex === index ? { ...draft, ...updates } : draft
    )));
  };

  const handleShopHeroPosterUpload = async () => {
    if (!shopHeroPosterDrafts.length) return;
    const draftsToUpload = shopHeroPosterDrafts;
    setShopHeroPosterUploading(true);
    try {
      const headers = getAuthHeaders();
      let savedPosters = shopHeroPosters.filter((poster) => poster.image_url !== '/hero_bg_img.jpeg');
      for (const draft of draftsToUpload) {
        const preparedFile = await prepareImageForUpload(draft.file);
        const formData = new FormData();
        formData.append('file', preparedFile);
        const uploadResponse = await axios.post(`${API_URL}/api/uploads`, formData, { headers });
        const imageUrl = uploadResponse.data?.url;
        if (!imageUrl) throw new Error('Image upload did not return a URL');

        const response = await axios.post(
          `${API_URL}/api/shop/hero-poster`,
          {
            image_url: imageUrl,
            eyebrow: draft.eyebrow,
            title: draft.title,
            description: draft.description,
          },
          { headers }
        );
        const slides = Array.isArray(response.data?.slides)
          ? response.data.slides
          : [...savedPosters, {
            image_url: imageUrl,
            eyebrow: draft.eyebrow,
            title: draft.title,
            description: draft.description,
          }];
        savedPosters = slides;
        setShopHeroPosters(slides);
        setShopHeroPosterDrafts((drafts) => drafts.slice(1));
      }
      if (shopHeroPosterInputRef.current) shopHeroPosterInputRef.current.value = '';
      toast.success(draftsToUpload.length === 1 ? 'Shop hero poster updated' : 'Shop hero posters updated');
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message || 'Failed to update hero poster');
    } finally {
      setShopHeroPosterUploading(false);
    }
  };

  const handleShopHeroPosterDelete = async (imageUrl) => {
    setShopHeroPosterDeletingUrl(imageUrl);
    try {
      const response = await axios.delete(`${API_URL}/api/shop/hero-poster`, {
        headers: getAuthHeaders(),
        data: { image_url: imageUrl },
      });
      const slides = Array.isArray(response.data?.slides)
        ? response.data.slides
        : shopHeroPosters.filter((poster) => poster.image_url !== imageUrl);
      setShopHeroPosters(slides.length
        ? slides
        : [{ image_url: '/hero_bg_img.jpeg', eyebrow: '', title: '', description: '' }]);
      toast.success('Shop hero poster removed');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove hero poster');
    } finally {
      setShopHeroPosterDeletingUrl(null);
    }
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    if (!announcementId) return;

    try {
      await axios.delete(`${API_URL}/api/admin/announcement/${announcementId}`, { headers: getAuthHeaders() });
      setAnnouncementHistory((prev) => prev.filter((item) => item.id !== announcementId));
      toast.success('Announcement deleted');
      if (currentAnnouncement.message && announcementHistory.some((item) => item.id === announcementId)) {
        setCurrentAnnouncement({ message: '', author: '', updated_at: null });
        const dismissedKey = `cashhub-announcement-dismissed:${user?.id || 'guest'}`;
        localStorage.removeItem(dismissedKey);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete announcement');
    }
  };

  const handleOpenDepositForMember = (memberId) => {
    setActiveTab('members');
    const member = members.find((m) => m.id === memberId);
    const dayOfMonth = new Date().getDate();
    const premiumAmountPerSlot = dayOfMonth <= 10 ? 55000 : dayOfMonth <= 20 ? 58000 : 58000 * 1.03;
    const minAmount = member?.membership_type === 'premium' ? premiumAmountPerSlot * (member?.max_guarantees ?? 1) : 500;
    setDepositTargetUserId(memberId);
    setDepositType('savings');
    setDepositAmount(String(minAmount));
    setDepositDescription('');
    setDepositDeductLateFee(false);
    setDepositDialogOpen(true);
  };

  const handleOpenAdminLoanForMember = (memberId) => {
    setActiveTab('members');
    setAdminLoanDialogOpenMemberId(memberId);
    setAdminLoanAmount('');
    setAdminLoanGuarantor('no_guarantor');
    setAdminLoanReason('');
    setAdminLoanDialogOpen(true);
  };

  const handleLoan = async (e) => {
    e.preventDefault();
    if (!loanGuarantor) {
      toast.error('Please select a guarantor');
      return;
    }
    const loanAmountValue = parseFloat(loanAmount) || 0;
    const remainingLoanLimit = Math.max(0, userMaxLoan - userActiveLoanPrincipal);
    if (loanAmountValue > remainingLoanLimit) {
      toast.error(`You can request up to UGX ${Number(remainingLoanLimit).toLocaleString()} more. Your total loan limit is UGX ${Number(userMaxLoan).toLocaleString()}.`);
      return;
    }
    const selectedGuarantor = members.find((m) => m.id === loanGuarantor);
    if (!selectedGuarantor) {
      toast.error('Selected guarantor not found');
      return;
    }
      if (((selectedGuarantor.membership_type || '').toLowerCase() !== 'premium') && loanAmountValue > 0) {
      const requiredSavings = loanAmountValue / 2;
      if ((selectedGuarantor.total_savings || 0) < requiredSavings) {
        toast.error('Selected ordinary guarantor must have savings equal to at least 50% of the requested loan');
        return;
      }
    }
    try {
      await axios.post(
        `${API_URL}/api/loans/request`,
        { 
          amount: loanAmountValue, 
          guarantor_id: loanGuarantor,
          reason: loanReason 
        },
        { headers: getAuthHeaders() }
      );

      const guarantor = members.find((member) => member.id === loanGuarantor);
      const message = `Hi ${guarantor?.name || 'guarantor'}, I (${user?.name || 'member'}) have requested a UGX ${Number(loanAmountValue).toLocaleString()} loan. Please log in to approve or reject this request. Thank you.`;
      const guarantorWhatsAppUrl = guarantor?.phone ? buildWhatsAppUrl(guarantor.phone, message) : null;

      toast.success('Loan request submitted');
      setLoanDialogOpen(false);
      setLoanAmount('');
      setLoanGuarantor('');
      setLoanReason('');
      if (guarantorWhatsAppUrl) {
        setNotifyGuarantorDialog({
          name: guarantor?.name || 'Guarantor',
          phone: guarantor?.phone || '',
          url: guarantorWhatsAppUrl,
        });
      }
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit loan request');
    }
  };

  const handleAdminCreateLoan = async (e) => {
    e.preventDefault();
    if (!adminLoanDialogOpenMemberId) {
      toast.error('No member selected for this loan');
      return;
    }

    const amountValue = parseFloat(adminLoanAmount) || 0;
    if (amountValue <= 0) {
      toast.error('Please enter a valid loan amount');
      return;
    }

    try {
      const payload = {
        member_id: adminLoanDialogOpenMemberId,
        amount: amountValue,
        reason: adminLoanReason || undefined,
      };
      if (adminLoanGuarantor && adminLoanGuarantor !== 'no_guarantor') {
        payload.guarantor_id = adminLoanGuarantor;
      }

      await axios.post(
        `${API_URL}/api/loans/admin/create`,
        payload,
        { headers: getAuthHeaders() }
      );

      toast.success('Loan added to member account');
      setAdminLoanDialogOpen(false);
      setAdminLoanDialogOpenMemberId(null);
      setAdminLoanAmount('');
      setAdminLoanGuarantor('');
      setAdminLoanReason('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create loan');
    }
  };

  const handleWithdrawal = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API_URL}/api/withdrawals/request`,
        { 
          amount: parseFloat(withdrawalAmount), 
          withdrawal_type: withdrawalType,
          reason: withdrawalReason 
        },
        { headers: getAuthHeaders() }
      );
      toast.success('Withdrawal request submitted');
      setWithdrawalDialogOpen(false);
      setWithdrawalAmount('');
      setWithdrawalType('savings');
      setWithdrawalReason('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit withdrawal');
    }
  };

  const handleCancelWithdrawalNotice = async (withdrawalId) => {
    if (!window.confirm('Cancel your full-balance withdrawal notice? Your funds will remain in your account.')) return;
    try {
      await axios.delete(`${API_URL}/api/withdrawals/${withdrawalId}`, {
        headers: getAuthHeaders(),
      });
      fetchData._cache = null;
      setWithdrawals((previous) => previous.filter((withdrawal) => withdrawal.id !== withdrawalId));
      toast.success('Withdrawal notice cancelled. Your funds remain in your account.');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to cancel withdrawal notice');
    }
  };

  const selectWithdrawalType = (type) => {
    setWithdrawalType(type);
    if (type === 'leaving_group') {
      setWithdrawalAmount(String(
        Number(user?.total_savings || 0) + Number(user?.development_fund || 0)
      ));
    }
  };

  const getWithdrawalNoticeText = (withdrawal) => {
    if (withdrawal.status !== 'waiting_period' || !withdrawal.approval_available_at) return null;
    const dueDate = new Date(withdrawal.approval_available_at);
    const daysRemaining = Math.max(0, Math.ceil((dueDate.getTime() - countdownNow) / (24 * 60 * 60 * 1000)));
    return daysRemaining > 0
      ? `Admin approval in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} (${dueDate.toLocaleDateString()})`
      : 'Notice complete; awaiting admin approval queue';
  };

  const handleAddPettyCash = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API_URL}/api/petty-cash/add`,
        { 
          amount: parseFloat(pettyCashAmount), 
          description: pettyCashDescription,
          category: pettyCashCategory
        },
        { headers: getAuthHeaders() }
      );
      toast.success('Petty cash expense added');
      setPettyCashDialogOpen(false);
      setPettyCashAmount('');
      setPettyCashDescription('');
      setPettyCashCategory('general');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add petty cash');
    }
  };

  const handleDeletePettyCash = async (entryId) => {
    if (!window.confirm('Delete this petty cash entry?')) return;
    try {
      await axios.delete(`${API_URL}/api/petty-cash/${entryId}`, { headers: getAuthHeaders() });
      toast.success('Petty cash entry deleted');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete entry');
    }
  };

  const handleApproveTransaction = async (type, id, approved, deductLateFee = false) => {
    try {
      const payload = {
        transaction_id: id,
        approved,
      };
      if (type === 'deposits') {
        payload.deduct_late_fee = deductLateFee;
      }

      await axios.post(
        `${API_URL}/api/${type}/approve`,
        payload,
        { headers: getAuthHeaders() }
      );
      stopOrderNotificationSound();
      toast.success(`${approved ? 'Approved' : 'Rejected'} successfully`);
      fetchData();
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed');
    }
  };

  const handleApproveQuickLoan = async (id, approved) => {
    try {
      await axios.post(
        `${API_URL}/api/quick-loans/approve`,
        { transaction_id: id, approved },
        { headers: getAuthHeaders() }
      );
      stopOrderNotificationSound();
      toast.success(`${approved ? 'Approved' : 'Rejected'} successfully`);
      fetchData();
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed');
    }
  };

  const handleRepayQuickLoan = async (loanId, currentOutstanding) => {
    const amount = prompt(`Enter repayment amount (Outstanding: ${formatCurrency(currentOutstanding)}):`);
    if (!amount || isNaN(parseFloat(amount))) return;
    try {
      await axios.post(
        `${API_URL}/api/quick-loans/${loanId}/repay`,
        { amount: parseFloat(amount) },
        { headers: getAuthHeaders() }
      );
      toast.success('Repayment submitted for administrator approval');
      fetchData();
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to record payment');
    }
  };

  const handleSetRole = async (userId, newRole) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/set-role`,
        { user_id: userId, new_role: newRole },
        { headers: getAuthHeaders() }
      );
      toast.success(`Role updated to ${newRole}`);
      fetchData._cache = null;
      await fetchData();
      await refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update role');
    }
  };

  const handleSetMembership = async (userId, membershipType) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/set-membership`,
        { user_id: userId, membership_type: membershipType },
        { headers: getAuthHeaders() }
      );
      toast.success(`Membership updated to ${membershipType}`);
      fetchData._cache = null;
      await fetchData();
      await refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update membership');
    }
  };

  const handleSetMemberVerification = async (userId, verified) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/set-member-verification`,
        { user_id: userId, verified },
        { headers: getAuthHeaders() }
      );
      setMembers((prevMembers) =>
        prevMembers.map((member) =>
          member.id === userId ? { ...member, is_verified: verified } : member
        )
      );
      toast.success(verified ? 'Member verified' : 'Member verification removed');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update member verification');
    }
  };

  const handleAssignMemberCode = async (userId, memberCode = null) => {
    try {
      const previousCode = members.find((member) => member.id === userId)?.member_code;
      const response = await axios.post(
        `${API_URL}/api/admin/assign-member-code`,
        { user_id: userId, member_code: memberCode },
        { headers: getAuthHeaders() }
      );
      setMembers((prevMembers) =>
        prevMembers.map((member) =>
          member.id === userId ? { ...member, member_code: response.data.member_code } : member
        )
      );
      toast.success(
        `${previousCode ? 'Member code updated' : 'Member code assigned'}: ${response.data.member_code}`
      );
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to assign member code');
    }
  };

  const handlePromptMemberCode = (userId) => {
    const memberCode = window.prompt('Enter a unique member code (3-32 letters, numbers, hyphens, or underscores):');
    if (memberCode === null) return;
    handleAssignMemberCode(userId, memberCode);
  };

  const handleSetMaxGuarantees = async (userId, maxGuarantees) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/set-max-guarantees`,
        { user_id: userId, max_guarantees: maxGuarantees },
        { headers: getAuthHeaders() }
      );
      setMembers((prevMembers) =>
        prevMembers.map((member) =>
          member.id === userId ? { ...member, max_guarantees: maxGuarantees } : member
        )
      );
      toast.success(`Max guarantees updated to ${maxGuarantees}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update max guarantees');
    }
  };

  const handleDeleteMember = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this member?')) return;
    try {
      await axios.delete(`${API_URL}/api/members/${userId}`, { headers: getAuthHeaders() });
      toast.success('Member deleted');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete member');
    }
  };

  const handleRepayLoan = async (loanId, amount) => {
    const repayAmount = prompt('Enter repayment amount:');
    if (!repayAmount) return;
    try {
      await axios.post(
        `${API_URL}/api/loans/${loanId}/repay?amount=${parseFloat(repayAmount)}`,
        {},
        { headers: getAuthHeaders() }
      );
      toast.success('Payment recorded');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to record payment');
    }
  };

  const handleGuarantorApproval = async (loanId, approved) => {
    const action = approved ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${action} this loan as guarantor?`)) return;
    try {
      await axios.post(
        `${API_URL}/api/loans/guarantor-approve`,
        { loan_id: loanId, approved },
        { headers: getAuthHeaders() }
      );
      stopOrderNotificationSound();
      toast.success(approved ? 'Loan approved — sent to admin for final approval' : 'Loan rejected');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to process guarantor approval');
    }
  };

  const handleDeleteRecord = async (kind, id) => {
    const labels = { deposits: 'deposit', loans: 'loan', withdrawals: 'withdrawal', 'petty-cash': 'petty cash entry' };
    if (!window.confirm(`Delete this ${labels[kind]}? This cannot be undone.`)) return;
    try {
      if (kind === 'loans' && String(id).startsWith('quick_')) {
        const quickId = String(id).replace(/^quick_/, '');
        await axios.delete(`${API_URL}/api/quick-loans/${quickId}`, { headers: getAuthHeaders() });
      } else {
        await axios.delete(`${API_URL}/api/${kind}/${id}`, { headers: getAuthHeaders() });
      }
      toast.success(`${labels[kind].charAt(0).toUpperCase() + labels[kind].slice(1)} deleted`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to delete ${labels[kind]}`);
    }
  };

  const handleToggleFinancialDeposit = (depositId) => {
    const deposit = deposits.find((item) => item.id === depositId);
    if (deposit?.status === 'approved') return;

    setSelectedFinancialDeposits((prev) => {
      const next = new Set(prev);
      if (next.has(depositId)) {
        next.delete(depositId);
      } else {
        next.add(depositId);
      }
      return next;
    });
  };

  const handleSelectAllFinancialDeposits = (checked) => {
    if (checked) {
      setSelectedFinancialDeposits(new Set(
        deposits
          .filter((d) => d.status !== 'approved')
          .map((d) => d.id)
      ));
    } else {
      setSelectedFinancialDeposits(new Set());
    }
  };

  const handleDeleteSelectedFinancialDeposits = async () => {
    const ids = Array.from(selectedFinancialDeposits);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} selected deposit(s)? This action cannot be undone.`)) return;
    try {
      await axios.post(
        `${API_URL}/api/deposits/batch-delete`,
        { order_ids: ids },
        { headers: getAuthHeaders() }
      );
      setSelectedFinancialDeposits(new Set());
      fetchData();
      toast.success(`${ids.length} deposit(s) deleted.`);
    } catch (err) {
      console.error('Failed to delete selected deposits:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete selected deposits');
    }
  };

  const handleToggleFinancialLoan = (loanId) => {
    setSelectedFinancialLoans((prev) => {
      const next = new Set(prev);
      if (next.has(loanId)) {
        next.delete(loanId);
      } else {
        next.add(loanId);
      }
      return next;
    });
  };

  const handleSelectAllFinancialLoans = (checked) => {
    if (checked) {
      setSelectedFinancialLoans(new Set(loans.map((l) => l.id)));
    } else {
      setSelectedFinancialLoans(new Set());
    }
  };

  const handleDeleteSelectedFinancialLoans = async () => {
    const ids = Array.from(selectedFinancialLoans);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} selected loan(s)? This action cannot be undone.`)) return;
    try {
      await axios.post(
        `${API_URL}/api/loans/batch-delete`,
        { order_ids: ids },
        { headers: getAuthHeaders() }
      );
      setSelectedFinancialLoans(new Set());
      fetchData();
      toast.success(`${ids.length} loan(s) deleted.`);
    } catch (err) {
      console.error('Failed to delete selected loans:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete selected loans');
    }
  };

  const handleToggleFinancialWithdrawal = (withdrawalId) => {
    setSelectedFinancialWithdrawals((prev) => {
      const next = new Set(prev);
      if (next.has(withdrawalId)) {
        next.delete(withdrawalId);
      } else {
        next.add(withdrawalId);
      }
      return next;
    });
  };

  const handleSelectAllFinancialWithdrawals = (checked) => {
    if (checked) {
      setSelectedFinancialWithdrawals(new Set(withdrawals.map((w) => w.id)));
    } else {
      setSelectedFinancialWithdrawals(new Set());
    }
  };

  const handleDeleteSelectedFinancialWithdrawals = async () => {
    const ids = Array.from(selectedFinancialWithdrawals);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} selected withdrawal(s)? This action cannot be undone.`)) return;
    try {
      await axios.post(
        `${API_URL}/api/withdrawals/batch-delete`,
        { order_ids: ids },
        { headers: getAuthHeaders() }
      );
      setSelectedFinancialWithdrawals(new Set());
      fetchData();
      toast.success(`${ids.length} withdrawal(s) deleted.`);
    } catch (err) {
      console.error('Failed to delete selected withdrawals:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete selected withdrawals');
    }
  };

  const handleToggleFinancialPettyCash = (entryId) => {
    setSelectedFinancialPettyCash((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) {
        next.delete(entryId);
      } else {
        next.add(entryId);
      }
      return next;
    });
  };

  const handleSelectAllFinancialPettyCash = (checked) => {
    if (checked) {
      setSelectedFinancialPettyCash(new Set((financials?.petty_cash_items || []).map((pc) => pc.id)));
    } else {
      setSelectedFinancialPettyCash(new Set());
    }
  };

  const handleDeleteSelectedFinancialPettyCash = async () => {
    const ids = Array.from(selectedFinancialPettyCash);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} selected petty cash entry(s)? This action cannot be undone.`)) return;
    try {
      await axios.post(
        `${API_URL}/api/petty-cash/batch-delete`,
        { order_ids: ids },
        { headers: getAuthHeaders() }
      );
      setSelectedFinancialPettyCash(new Set());
      fetchData();
      toast.success(`${ids.length} petty cash entry(s) deleted.`);
    } catch (err) {
      console.error('Failed to delete selected petty cash entries:', err);
      toast.error(err.response?.data?.detail || 'Failed to delete selected petty cash entries');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending_guarantor: 'bg-[#E8B25C]/20 text-[#E8B25C] border-[#E8B25C]/30',
      pending_admin: 'bg-[#D48C70]/20 text-[#D48C70] border-[#D48C70]/30',
      waiting_period: 'bg-[#D48C70]/20 text-[#D48C70] border-[#D48C70]/30',
      pending: 'bg-[#E8B25C]/20 text-[#E8B25C] border-[#E8B25C]/30',
      approved: 'bg-[#347242]/20 text-[#347242] border-[#347242]/30',
      rejected: 'bg-[#D05A49]/20 text-[#D05A49] border-[#D05A49]/30',
      rejected_by_guarantor: 'bg-[#D05A49]/20 text-[#D05A49] border-[#D05A49]/30',
      repaid: 'bg-[#2C5530]/20 text-[#2C5530] border-[#2C5530]/30',
    };
    const icons = {
      pending_guarantor: <Clock className="w-3 h-3" />,
      pending_admin: <Clock className="w-3 h-3" />,
      waiting_period: <Clock className="w-3 h-3" />,
      pending: <Clock className="w-3 h-3" />,
      approved: <CheckCircle className="w-3 h-3" />,
      rejected: <XCircle className="w-3 h-3" />,
      rejected_by_guarantor: <XCircle className="w-3 h-3" />,
      repaid: <CheckCircle className="w-3 h-3" />,
    };
    const labels = {
      pending_guarantor: 'Awaiting Guarantor',
      pending_admin: 'Awaiting Admin',
      waiting_period: '2-Month Notice',
      rejected_by_guarantor: 'Rejected by Guarantor',
    };
    const label = labels[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : '');
return (
       <Badge className={`${styles[status] || styles.pending} flex items-center gap-1 border`}>
         {icons[status] || icons.pending}
         {label}
       </Badge>
     );
  };

  const renderProductStatusBadge = (product) => {
    const status = product?._status || normalizeProductStatus(product);
    const styles = {
      approved: 'bg-[#DEF2DD] text-[#2C5530] border-[#2C5530]/20',
      pending: 'bg-[#FEF6E8] text-[#C57A17] border-[#E8B25C]/30',
      rejected: 'bg-[#FBD7D4] text-[#D05A49] border-[#D05A49]/30',
      cancelled: 'bg-[#F1F1F1] text-[#7A4A42] border-[#D48C70]/30',
    };
    const icons = {
      approved: <CheckCircle className="w-3 h-3" />,
      pending: <Clock className="w-3 h-3" />,
      rejected: <XCircle className="w-3 h-3" />,
      cancelled: <XCircle className="w-3 h-3" />,
    };
    const labels = {
      approved: 'Approved',
      pending: 'Pending Approval',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
    };
    return (
      <Badge className={`${styles[status] || styles.pending} flex items-center gap-1 border`}>
        {icons[status] || icons.pending}
        {labels[status] || status}
      </Badge>
    );
  };

  const handleCancelProduct = async (product) => {
    if (!window.confirm(`Cancel listing "${product.title}"? It will be removed from the shop.`)) return;
    try {
      await axios.patch(`${API_URL}/api/products/${product.id}`, {
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      }, { headers: getAuthHeaders() });
      setMyProducts((prev) => prev.map((p) =>
        p.id === product.id ? { ...p, status: 'cancelled', cancelled_at: new Date().toISOString() } : p
      ));
      toast.success('Product cancelled.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel product');
    }
  };

  // Maps an order's status to a buyer-facing progress bar so a buyer can see
  // how far along their purchase is, from request through to delivery.
  const describeOrderTracking = (order) => {
    const status = String(order?.status || 'pending').toLowerCase();
    const cancelled = status === 'rejected' || status === 'cancelled';

    if (status === 'delivered' || order?.delivered || order?.delivered_at) {
      return {
        progress: 100,
        statusLabel: 'Delivered',
        statusStyles: 'bg-[#DEF2DD] text-[#2C5530]',
        note: 'Your order has been delivered.',
      };
    }
    if (status === 'shipped' || order?.shipped) {
      return {
        progress: 75,
        statusLabel: 'Shipped',
        statusStyles: 'bg-[#2C5530]/10 text-[#2C5530]',
        note: 'On the way to you.',
      };
    }
    if (cancelled) {
      return {
        progress: 100,
        statusLabel: status === 'rejected' ? 'Rejected' : 'Cancelled',
        statusStyles: 'bg-[#FBD7D4] text-[#D05A49]',
        note: status === 'rejected' ? 'The seller declined this order.' : 'This order was cancelled.',
      };
    }
    if (status === 'processing') {
      return {
        progress: 65,
        statusLabel: 'Processing',
        statusStyles: 'bg-[#2C5530]/10 text-[#2C5530]',
        note: 'The seller is preparing your order.',
      };
    }
    if (status === 'approved') {
      return {
        progress: 50,
        statusLabel: 'Approved',
        statusStyles: 'bg-[#DEF2DD] text-[#2C5530]',
        note: 'Accepted by the seller. Awaiting preparation.',
      };
    }
    return {
      progress: 25,
      statusLabel: 'Pending',
      statusStyles: 'bg-[#FEF6E8] text-[#C57A17]',
      note: 'Awaiting seller review.',
    };
  };

  const isMember = user?.role === 'member';
  const navItems = isSellerMember
    ? [
        { id: 'overview', label: 'Overview', icon: Wallet },
        { id: 'marketplace', label: 'Orders', icon: ShoppingCart },
      ]
    : [
        { id: 'overview', label: 'Overview', icon: Wallet },
        { id: 'financials', label: 'Financials', icon: BarChart3 },
        { id: 'members', label: 'Members', icon: Users },
        { id: 'projects', label: 'Projects', icon: MessageCircle },
        { id: 'marketplace', label: 'Orders', icon: ShoppingCart },
      ];

  if (!isSellerMember && (isAdmin || isTreasurer)) {
    navItems.push({ id: 'services', label: 'Services', icon: Store });
  }

  if (!isSellerMember && isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin', icon: Shield });
  }
  navItems.push({ id: 'settings', label: 'Settings', icon: Settings });

  const moreNavItemIds = new Set(['financials', 'members', 'services', 'admin', 'settings']);
  const primaryNavItems = navItems.filter((item) => !moreNavItemIds.has(item.id));
  const moreNavItems = navItems.filter((item) => moreNavItemIds.has(item.id));
  const isMoreNavItemActive = moreNavItems.some((item) => activeTab === item.id);
  const handleNavItemClick = (item) => {
    if (item.id === 'services') navigate('/services-management');
    else if (item.id === 'settings') navigate('/settings');
    else setActiveTab(item.id);
    setMobileMoreMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const loanAmountValue = parseFloat(loanAmount) || 0;

  const getRemainingGuaranteeSlots = (member) => {
    if (typeof member?.remaining_guarantee_slots === 'number') {
      return Math.max(0, member.remaining_guarantee_slots);
    }

    const currentGuarantees = loans.filter(l => 
      l.guarantor_id === member.id && 
      ['pending_guarantor', 'pending_admin', 'approved'].includes(l.status) && 
      !l.repaid
    ).length;
    const maxGuarantees = member.max_guarantees ?? 2;
    return Math.max(0, maxGuarantees - currentGuarantees);
  };

  // Get eligible guarantors: any member except self, with available guarantee slots.
  // Ordinary guarantors must have at least 50% of the requested loan amount in savings.
  const eligibleGuarantors = members.filter(m => {
    if (m.id === user?.id) return false;
    const remainingSlots = getRemainingGuaranteeSlots(m);
    if (remainingSlots <= 0) return false;
    if (((m.membership_type || '').toLowerCase()) === 'premium') return true;
    if (loanAmountValue <= 0) return true;
    return (m.total_savings || 0) >= loanAmountValue / 2;
  });

// Loans where current user is the selected guarantor and awaiting their approval
  const pendingGuarantorLoans = loans.filter(l => 
    l.guarantor_id === user?.id && l.status === 'pending_guarantor'
  );

  useEffect(() => {
    if (!user?.id) {
      setGuarantorLoanPopupDismissed(false);
      return;
    }
    const dismissedKey = `cashhub-guarantor-loan-popup:${user.id}`;
    const dismissed = localStorage.getItem(dismissedKey) === 'true';
    setGuarantorLoanPopupDismissed(dismissed);
  }, [user?.id]);

  const myQuickLoans = (isAdmin || isTreasurer ? quickLoans : userQuickLoans).filter(q => 
    !q.repaid && (q.status === 'approved' || q.status === 'pending_treasurer')
  );

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <Toaster position="top-right" richColors />
      
      {dataLoading && (
        <div
          role="status"
          className="fixed left-0 right-0 z-40 border-b border-[#E8B25C] bg-[#FFF3D6] p-2 text-center text-sm font-medium text-[#704A00]"
          style={{ top: 'calc(max(env(safe-area-inset-top), 12px) + 4rem + 12px)' }}
        >
          Loading data...
        </div>
      )}

      {popupAnnouncements.length > 0 && !announcementDismissed && !isSellerMember && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-[#190b08]/55 px-4 pointer-events-none">
          <div className="pointer-events-auto max-w-xl w-full overflow-hidden rounded-2xl border-2 border-[#D05A49] bg-white shadow-2xl shadow-[#D05A49]/30 ring-4 ring-[#E8B25C]/25 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-3 bg-[#D05A49] px-5 py-3 text-white">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 animate-pulse">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold uppercase tracking-[0.16em]">Group announcement</p>
                <p className="text-xs font-medium text-white/85">Important message from Class one savings group</p>
              </div>
              <button
                type="button"
                aria-label="Close announcement"
                onClick={() => {
                  setAnnouncementDismissed(true);
                }}
                className="shrink-0 rounded-full p-1.5 text-white transition-colors hover:bg-white/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 p-5">
                <div className="mb-3 text-xs font-bold uppercase tracking-wide text-[#D05A49]">Read this before continuing</div>
                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {popupAnnouncements.map((item) => (
                    <div key={item.id || `${item.author}-${item.updated_at}-${item.message}`} className="rounded-xl border border-[#F3D7D1] bg-[#FFF7F4] p-3">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-[#1E231F] break-words">{item.message}</p>
                      {item.author && (
                        <p className="mt-2 text-[11px] text-[#7A4A42]">
                          From: {item.author}
                          {item.updated_at ? ` • ${new Date(item.updated_at).toLocaleString()}` : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t border-[#F3D7D1] bg-[#FFFDFC] px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  const announcementKey = currentAnnouncement.updated_at || currentAnnouncement.message;
                  const dismissedKey = `cashhub-announcement-dismissed:${user?.id || 'guest'}:${announcementKey}`;
                  localStorage.setItem(dismissedKey, 'true');
                  setAnnouncementDismissed(true);
                }}
                className="text-xs font-semibold text-[#7A4A42] underline underline-offset-2 hover:text-[#D05A49]"
              >
                Don't show this message again
              </button>
            </div>
          </div>
        </div>
      )}

      {!isSellerMember && pendingGuarantorLoans.length > 0 && !guarantorLoanPopupDismissed && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto max-w-lg w-full rounded-2xl border border-[#D48C70]/30 bg-white p-5 shadow-xl ring-1 ring-[#D48C70]/20">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#D48C70]">Loan approval needed</div>
                <h3 className="text-lg font-bold text-[#1E231F]">You have a guarantor request pending</h3>
                <div className="mt-3 space-y-2">
                  {pendingGuarantorLoans.slice(0, 3).map((loan) => (
                    <div key={loan.id} className="rounded-xl bg-[#FFF7F4] p-3 border border-[#F3D7D1]">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#1E231F]">{loan.user_name}</p>
                          <p className="text-sm text-[#5C665D]">
                            requests <span className="font-semibold text-[#D48C70]">{formatCurrency(loan.amount)}</span>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleGuarantorApproval(loan.id, true)}
                            className="rounded-full bg-[#347242] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2C5530]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGuarantorApproval(loan.id, false)}
                            className="rounded-full border border-[#D05A49] px-3 py-1.5 text-xs font-medium text-[#D05A49] hover:bg-[#D05A49]/10"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close loan request notification"
                onClick={() => {
                  const dismissedKey = `cashhub-guarantor-loan-popup:${user?.id}`;
                  localStorage.setItem(dismissedKey, 'true');
                  setGuarantorLoanPopupDismissed(true);
                }}
                className="rounded-full p-1.5 text-[#5C665D] hover:bg-[#F5F7F5] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Navigation */}
      <nav ref={dashboardNavRef} className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-[#E8EBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-2">
            <div className="dashboard-brand flex min-w-9 shrink-0 items-center gap-2">
              <AppBackButton onBack={() => setActiveTab('overview')} iconOnly className="shrink-0" />
              <img 
                src="/logo.png" 
                alt="Class One Logo"
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
              <span className="dashboard-brand-name hidden whitespace-nowrap text-lg font-bold font-['Manrope'] text-[#1E231F] xl:inline-block">Class One Savings</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden min-w-0 flex-1 items-center justify-center gap-0 md:flex lg:gap-1">
              {primaryNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavItemClick(item)}
                  aria-label={item.label}
                  title={item.label}
                  data-testid={`nav-${item.id}`}
                  className={`whitespace-nowrap rounded-full px-2 py-2 text-sm font-medium transition-all lg:px-3 ${
                    activeTab === item.id
                      ? 'bg-[#2C5530] text-white'
                      : 'text-[#5C665D] hover:bg-[#E8EBE8]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.icon && <item.icon className="h-4 w-4" />}
                    <span>{item.label}</span>
                  </span>
                </button>
              ))}
              {moreNavItems.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      data-testid="nav-see-more"
                      aria-label="See more navigation options"
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-2 text-sm font-medium transition-all xl:px-3 ${
                        isMoreNavItemActive
                          ? 'bg-[#2C5530] text-white'
                          : 'text-[#5C665D] hover:bg-[#E8EBE8]'
                      }`}
                    >
                      See more
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="z-[10000] min-w-44 rounded-xl border-[#E8EBE8] bg-white p-1.5 shadow-lg">
                    {moreNavItems.map((item) => (
                      <DropdownMenuItem
                        key={item.id}
                        onSelect={() => handleNavItemClick(item)}
                        data-testid={`nav-${item.id}`}
                        className={`cursor-pointer rounded-lg px-3 py-2 ${
                          activeTab === item.id
                            ? 'bg-[#2C5530] text-white focus:bg-[#2C5530] focus:text-white'
                            : 'text-[#5C665D] focus:bg-[#E8EBE8] focus:text-[#1E231F]'
                        }`}
                      >
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#347242]/10 text-sm font-bold text-[#347242]">
                {user?.profile_picture_url ? (
                  <img
                    src={resolveImageUrl(user.profile_picture_url, API_URL)}
                    alt="Your profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user?.name?.charAt(0)?.toUpperCase() || '?'
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/shop')}
                className="text-[#5C665D] hover:text-[#2C5530] hover:bg-[#ECF8E9]"
              >
                <ShoppingCart className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={logout}
                data-testid="logout-button"
                className="text-[#5C665D] hover:text-[#D05A49] hover:bg-[#D05A49]/10"
              >
                <LogOut className="w-5 h-5" />
              </Button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-[#5C665D]"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="md:hidden px-4 py-2 border-b border-[#E8EBE8]">
          <div className="flex items-center gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 rounded-full border border-slate-300 bg-[#F7FAF3] px-4 py-2 text-sm focus:border-[#2B6F38] focus:ring-2 focus:ring-[#2B6F38]/20"
            />
            <Button
              type="button"
              onClick={() => { if (searchQuery.trim()) navigate(`/category/all?search=${encodeURIComponent(searchQuery.trim())}`); }}
              className="bg-[#172B12] text-white hover:bg-[#0f2409] rounded-full px-3"
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E8EBE8] bg-white p-4">
            <div className="flex flex-col gap-2">
              {primaryNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavItemClick(item)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === item.id
                      ? 'bg-[#2C5530] text-white'
                      : 'text-[#5C665D] hover:bg-[#E8EBE8]'
                  }`}
                >
                  {item.icon && <item.icon className="w-5 h-5" />}
                  {item.label}
                </button>
              ))}
              {moreNavItems.length > 0 && (
                <div>
                  <button
                    type="button"
                    aria-expanded={mobileMoreMenuOpen}
                    aria-controls="mobile-more-navigation"
                    data-testid="mobile-nav-see-more"
                    onClick={() => setMobileMoreMenuOpen((open) => !open)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                      isMoreNavItemActive
                        ? 'bg-[#2C5530] text-white'
                        : 'text-[#5C665D] hover:bg-[#E8EBE8]'
                    }`}
                  >
                    <span>See more</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${mobileMoreMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileMoreMenuOpen && (
                    <div id="mobile-more-navigation" className="mt-2 flex flex-col gap-2 pl-4">
                      {moreNavItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleNavItemClick(item)}
                          data-testid={`mobile-nav-${item.id}`}
                          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                            activeTab === item.id
                              ? 'bg-[#2C5530] text-white'
                              : 'text-[#5C665D] hover:bg-[#E8EBE8]'
                          }`}
                        >
                          {item.icon && <item.icon className="h-5 w-5" />}
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

{/* Main Content */}
  <main className={`${activeTab === 'admin' ? 'w-full' : 'max-w-7xl mx-auto'} px-4 sm:px-6 lg:px-8 pt-16 pb-8`}>
         {/* Overview Tab */}
         {activeTab === 'overview' && (
           <div className="space-y-6 animate-fade-in">
             {!isSellerMember && rules?.member_financial_period_open === false && (
               <Card className="border border-[#D48C70]/40 bg-[#FFF7F2]" data-testid="member-financial-period-closed">
                 <CardContent className="flex items-start gap-3 p-4">
                   <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#A34E36]" />
                   <p className="text-sm font-medium text-[#7B3828]">{rules.member_financial_period_message}</p>
                 </CardContent>
               </Card>
             )}
             {activeWithdrawalNotice && (
               <Card className="overflow-hidden border border-[#D48C70]/35 bg-[#FFF7F2] shadow-sm dark:border-[#80513F]/60 dark:bg-[#302521]">
                 <CardContent className="space-y-4 p-5 sm:p-6">
                   <div className="flex flex-wrap items-start justify-between gap-4">
                     <div className="flex items-start gap-3">
                       <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D48C70]/15 text-[#A34E36] dark:bg-[#80513F]/30 dark:text-[#F0C5A9]">
                         <Clock className="h-5 w-5" />
                       </div>
                       <div>
                         <h2 className="font-['Manrope'] text-lg font-bold text-[#1E231F]">Your withdrawal notice is in progress</h2>
                         <p className="mt-1 text-sm text-[#5C665D]">
                           Full balance of {formatCurrency(activeWithdrawalNotice.amount)} including development fund
                         </p>
                         <p className="mt-1 text-sm font-semibold text-[#A34E36] dark:text-[#F0C5A9]">
                           {getWithdrawalNoticeText(activeWithdrawalNotice)}
                         </p>
                       </div>
                     </div>
                     <Button
                       type="button"
                       variant="outline"
                       className="border-[#D05A49]/50 text-[#A34E36] hover:bg-[#D05A49]/10 dark:border-[#A34E36] dark:text-[#F0C5A9]"
                       onClick={() => handleCancelWithdrawalNotice(activeWithdrawalNotice.id)}
                     >
                       <XCircle className="mr-2 h-4 w-4" />
                       Cancel notice
                     </Button>
                   </div>
                   <div>
                     <div
                       className="h-2.5 overflow-hidden rounded-full bg-[#E8DCD5] dark:bg-[#493A35]"
                       role="progressbar"
                       aria-label="Two-month withdrawal notice progress"
                       aria-valuemin={0}
                       aria-valuemax={60}
                       aria-valuenow={Math.min(60, Math.max(0, 60 - Math.ceil(
                         (new Date(activeWithdrawalNotice.approval_available_at).getTime() - countdownNow)
                         / (24 * 60 * 60 * 1000)
                       )))}
                     >
                       <div
                         className="h-full rounded-full bg-gradient-to-r from-[#D48C70] to-[#A34E36] transition-[width] duration-500"
                         style={{
                           width: `${Math.min(100, Math.max(0, (
                             (countdownNow - new Date(activeWithdrawalNotice.created_at).getTime())
                             / (new Date(activeWithdrawalNotice.approval_available_at).getTime()
                               - new Date(activeWithdrawalNotice.created_at).getTime())
                           ) * 100))}%`,
                         }}
                       />
                     </div>
                     <p className="mt-1.5 text-xs text-[#5C665D]">Once the 60-day notice ends, your request is sent to the treasurer for approval.</p>
                   </div>
                 </CardContent>
               </Card>
             )}
{isSellerMember ? (
                <div className="space-y-4">
                <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                  <CardContent className="p-8 space-y-4">
                    <div className="inline-flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#347242]/10 text-xl font-bold text-[#347242]">
                      {user?.profile_picture_url ? (
                        <img
                          src={resolveImageUrl(user.profile_picture_url, API_URL)}
                          alt={`${user.name || 'Your'} profile`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        user?.name?.charAt(0)?.toUpperCase() || <User className="h-6 w-6" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Seller overview</h2>
                      <p className="text-[#5C665D]">
                        Your account, your listed products, and the orders you are fulfilling.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-3">
                        <p className="text-xs text-[#5C665D] uppercase tracking-wide">Account</p>
                        <p className="text-sm font-bold text-[#1E231F]">{user?.name || 'Member'}</p>
                        <p className="text-xs text-[#5C665D]">{user?.membership_type || 'Seller'}</p>
                      </div>
                      <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-3">
                        <p className="text-xs text-[#5C665D] uppercase tracking-wide">Listed products</p>
                        <p className="text-sm font-bold text-[#1E231F]">{myProducts.length}</p>
                        <p className="text-xs text-[#5C665D]">{approvedProducts.length} approved</p>
                      </div>
                      <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-3">
                        <p className="text-xs text-[#5C665D] uppercase tracking-wide">Pending approval</p>
                        <p className="text-sm font-bold text-[#E8B25C]">{pendingProducts.length}</p>
                        <p className="text-xs text-[#5C665D]">awaiting admin</p>
                      </div>
                      <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-3">
                        <p className="text-xs text-[#5C665D] uppercase tracking-wide">Orders to fulfil</p>
                        <p className="text-sm font-bold text-[#1E231F]">{sellerOrders.length}</p>
                        <p className="text-xs text-[#5C665D]">{pendingOrdersCount} pending</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-lg">Recent incoming orders</CardTitle>
                      <CardDescription>
                        Track orders from your buyers and continue fulfilment in Orders.
                      </CardDescription>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setActiveTab('marketplace')}>
                      Manage orders
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {sellerOrders.length === 0 ? (
                      <p className="text-sm text-[#5C665D]">New orders will appear here.</p>
                    ) : (
                      <div className="divide-y divide-[#E8EBE8]">
                        {sellerOrders.slice(0, 3).map((order) => {
                          const tracking = describeOrderTracking(order);
                          return (
                            <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                              <div>
                                <p className="font-semibold text-[#1E231F]">
                                  Order #{order.id?.slice(-6).toUpperCase()} · {order.buyerName || 'Buyer'}
                                </p>
                                <p className="text-xs text-[#5C665D]">
                                  {order.productTitle || order.products?.map((product) => product.title).filter(Boolean).join(', ') || 'Product order'}
                                </p>
                              </div>
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tracking.statusStyles}`}>
                                {tracking.statusLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
                </div>
              ) : (
               <>
             {/* Stats Cards */}
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
               {/* Group balance includes savings and development funds, less petty cash. */}
               <Card className="md:col-span-2 lg:col-span-2 bg-[#2C5530] border-none shadow-lg" data-testid="total-balance-card">
                 <CardContent className="p-6">
                   <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                     <div className="min-w-0 w-full flex-1">
                       <p className="text-white/70 text-sm font-medium uppercase tracking-wide">Total Group Balance</p>
                       <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                         <p className="min-w-0 break-words text-2xl font-extrabold text-white font-numbers sm:text-4xl">
                           {accountBalanceVisible ? (stats ? formatCurrency(stats.total_group_balance) : '—') : '*****'}
                         </p>
                         <button
                           type="button"
                           onClick={() => setAccountBalanceVisible((visible) => !visible)}
                           aria-label={accountBalanceVisible ? 'Hide account balance' : 'Show account balance'}
                           aria-pressed={accountBalanceVisible}
                           className="shrink-0 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                         >
                           {accountBalanceVisible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                         </button>
                       </div>
                       <p className="text-white/70 text-sm mt-2">
                         {stats ? `${stats.total_members} members • Year ends ${stats.year_end_date}` : 'Loading...'}
                       </p>
                     </div>
                     <div className="flex w-full flex-row flex-wrap items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end">
                       <div className="hidden h-16 w-16 items-center justify-center rounded-full bg-white/20 sm:flex">
                         <Wallet className="w-8 h-8 text-white" />
                       </div>
                     </div>
                  </div>
                </CardContent>
              </Card>

              {/* My Savings */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[#5C665D] text-sm font-medium uppercase tracking-wide">My Savings</p>
                      <div className="mt-2">
                        <p className="text-2xl font-bold text-[#1E231F] font-numbers">
                          {accountBalanceVisible ? formatCurrency(user?.total_savings) : '*****'}
                        </p>
                      </div>
                    </div>
                    <div className="w-12 h-12 bg-[#347242]/10 rounded-full flex items-center justify-center">
                      <PiggyBank className="w-6 h-6 text-[#347242]" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {isPremium && (
                <Card className="bg-white border border-[#E8EBE8] shadow-sm" data-testid="my-petty-cash-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[#5C665D] text-sm font-medium uppercase tracking-wide">My Petty Cash</p>
                        <div className="mt-2">
                          <p className="text-2xl font-bold text-[#1E231F] font-numbers">
                            {accountBalanceVisible ? formatCurrency(user?.petty_cash_balance) : '*****'}
                          </p>
                        </div>
                      </div>
                      <div className="w-12 h-12 bg-[#E8B25C]/10 rounded-full flex items-center justify-center">
                        <Wallet className="w-6 h-6 text-[#A36D1D]" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Development Fund */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[#5C665D] text-sm font-medium uppercase tracking-wide">Development Fund</p>
                      <div className="mt-2">
                        <p className="text-2xl font-bold text-[#1E231F] font-numbers">
                          {accountBalanceVisible ? formatCurrency(user?.development_fund) : '*****'}
                        </p>
                      </div>
                      <p className="text-xs text-[#5C665D] mt-1">Non-withdrawable</p>
                    </div>
                    <div className="w-12 h-12 bg-[#D48C70]/10 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-[#D48C70]" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Loan Balance */}
              <Card className={`bg-white shadow-sm ${userLoanBalance > 0 ? 'border-[#D05A49]' : 'border-[#E8EBE8]'}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[#5C665D] text-sm font-medium uppercase tracking-wide">Outstanding Loan</p>
                      <div className="mt-2">
                        <p className={`text-2xl font-bold font-numbers ${userLoanBalance > 0 ? 'text-[#D05A49]' : 'text-[#347242]'}`}>
                          {accountBalanceVisible ? formatCurrency(userLoanBalance) : '*****'}
                        </p>
                      </div>
                      <p className="text-xs text-[#5C665D] mt-1">
                        {userLoanBalance > 0 ? 'Due for repayment' : 'No active loans'}
                      </p>
                      {missedAutoLoans.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('loans')}
                          className="mt-2 text-xs font-semibold text-[#A34E36] hover:underline"
                          data-testid="missed-auto-loans-link"
                        >
                          You missed {new Date(`${missedAutoLoans[0].month}-01T00:00:00`).toLocaleString('en-US', { month: 'long' })} - View
                        </button>
                      )}
                    </div>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${userLoanBalance > 0 ? 'bg-[#D05A49]/10' : 'bg-[#347242]/10'}`}>
                      <CreditCard className={`w-6 h-6 ${userLoanBalance > 0 ? 'text-[#D05A49]' : 'text-[#347242]'}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
            </div>

            {/* My order tracking - shows buyers how their shop orders are progressing */}
            {buyerOrders.length > 0 && (
              <Card className="bg-white border border-[#E8EBE8] shadow-sm" data-testid="my-orders-tracking">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#2C5530]" />
                    My order tracking
                  </CardTitle>
                  <CardDescription>
                    Follow the status of the orders you placed on the shop page, from request through approval to delivery.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="admin-table-scroll overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                          <th className="text-left py-3 px-3 font-semibold text-[#5C665D]">Order</th>
                          <th className="text-left py-3 px-3 font-semibold text-[#5C665D]">Product</th>
                          <th className="text-right py-3 px-3 font-semibold text-[#5C665D]">Total</th>
                          <th className="text-left py-3 px-3 font-semibold text-[#5C665D]">Placed</th>
                          <th className="text-center py-3 px-3 font-semibold text-[#5C665D]">Status</th>
                          <th className="text-left py-3 px-3 font-semibold text-[#5C665D]">Progress</th>
                          <th className="text-center py-3 px-3 font-semibold text-[#5C665D]">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buyerOrders.map((order) => {
                            const orderProducts = [];
                            if (order.products && Array.isArray(order.products) && order.products.length > 0) {
                              order.products.forEach((p) => {
                                const known = getProductById(p.product_id) || p;
                                orderProducts.push({
                                  title: known?.title || p.title || 'Product',
                                  price: Number(known?.price || p.price || 0),
                                  quantity: Number(p.quantity || 1),
                                });
                              });
                            }
                            const orderTotal = Number(order.total || orderProducts.reduce((sum, p) => sum + p.price * p.quantity, 0) || 0);
                            const requestedDate = order.created_at
                              ? new Date(order.created_at).toLocaleDateString()
                              : '—';
                            const tracking = describeOrderTracking(order);

                            return (
                              <tr key={order.id} className="border-b border-[#E8EBE8] last:border-0">
                                <td className="py-3 px-3 font-semibold text-[#1E231F]">
                                  #{order.id?.slice(-6).toUpperCase()}
                                </td>
                                <td className="py-3 px-3 text-[#4B5A45]">
                                  {orderProducts.length
                                    ? orderProducts.map((p) => `${p.title} ×${p.quantity}`).join(', ')
                                    : '—'}
                                </td>
                                <td className="py-3 px-3 text-right font-bold text-[#1E231F]">
                                  UGX {orderTotal.toLocaleString()}
                                </td>
                                <td className="py-3 px-3 text-[#4B5A45]">{requestedDate}</td>
                                <td className="py-3 px-3 text-center">
                                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tracking.statusStyles}`}>
                                    {tracking.statusLabel}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 flex-1 rounded-full bg-[#E8EBE8] overflow-hidden">
                                      <div
                                        className="h-full bg-[#2C5530] transition-all duration-300"
                                        style={{ width: `${tracking.progress}%` }}
                                      />
                                    </div>
                                    <span className="text-xs text-[#5C665D] w-8 text-right">{tracking.progress}%</span>
                                  </div>
                                  {tracking.note && (
                                    <p className="text-xs text-[#5C665D] mt-1">{tracking.note}</p>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="flex justify-center gap-2">
                                    <Button size="sm" variant="outline" onClick={() => handleDownloadOrderReceipt(order)}>
                                      <Receipt className="mr-1 h-4 w-4" />
                                      Receipt
                                    </Button>
                                    {!['delivered', 'rejected', 'cancelled'].includes(String(order.status || '').toLowerCase()) && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={remindingOrderId === order.id}
                                        onClick={() => handleRemindSeller(order.id)}
                                      >
                                        <MessageCircle className="mr-1 h-4 w-4" />
                                        {remindingOrderId === order.id ? 'Sending...' : 'Remind'}
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <div className={`grid grid-cols-1 gap-4 ${isTreasurer ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
              {!isTreasurer && (
              <Dialog open={depositDialogOpen} onOpenChange={setDepositDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="h-full bg-[#347242] hover:bg-[#2C5530] rounded-xl flex items-center justify-center gap-2 py-6">
                    <ArrowUpRight className="w-5 h-5" />
                    <span className="font-semibold">New Deposit</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">New Deposit</DialogTitle>
                     <DialogDescription className="text-[#5C665D]">{isTreasurer ? 'Submit a deposit request. Development fees can be added manually or applied automatically on savings approval.' : 'Submit a savings deposit request; development fees are applied automatically on approval'}</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleDeposit} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Deposit Type</Label>
                        <Select value={depositType} onValueChange={setDepositType}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="savings">Savings</SelectItem>
                             <SelectItem value="development_fee">Development Fee</SelectItem>
                             <SelectItem value="loan_payment">Pay Back Loan</SelectItem>
                           </SelectContent>
                        </Select>
                    </div>
                    {depositType === 'savings' && targetMembershipType === 'premium' && (
                      <div className="space-y-2">
                        <Label>Months to save for</Label>
                        <Select value={String(depositSavingsMonths)} onValueChange={(value) => setDepositSavingsMonths(Number(value))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[1,2,3,4,5,6,7,8,9,10,11,12].map((months) => (
                              <SelectItem key={months} value={String(months)}>{months} {months === 1 ? 'month' : 'months'}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-[#5C665D]">Premium members can prepay savings for future months. Savings are applied automatically to active auto-loans first; any remainder is credited to savings.</p>
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Amount (UGX)</Label>
                      <Input
                        type="number"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder={depositType === 'development_fee' ? '3000' : '500'}
                        required
                        min={depositType === 'development_fee' ? '3000' : '1'}
                      />
                      {depositType === 'development_fee' && (
                        <p className="text-xs text-[#5C665D]">Minimum UGX 3,000. Pay missed months together; this request needs treasurer approval.</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        value={depositDescription}
                        onChange={(e) => setDepositDescription(e.target.value)}
                        placeholder="Optional description..."
                      />
                     </div>
                      {depositType === 'savings' && new Date().getDate() > 10 && (
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={depositDeductLateFee}
                            onCheckedChange={setDepositDeductLateFee}
                          />
                          <span className="text-sm text-[#5C665D]">
                            Deduct any applicable late fee from this savings deposit
                          </span>
                        </div>
                      )}
                      {depositType === 'loan_payment' && (
                        <div className="space-y-3 p-3 bg-[#FAFAF8] rounded-lg border border-[#E8EBE8]">
                        <p className="text-xs text-[#5C665D]">Outstanding loan balance: {formatCurrency(userLoanBalance)}</p>
                        {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).length > 0 ? (
                          <>
                            <div className="space-y-2">
                              <Label>Select Loan</Label>
                              <Select value={repayLoanId} onValueChange={setRepayLoanId}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a loan" />
                                </SelectTrigger>
                                <SelectContent>
                                  {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).map((l) => {
                                    const total_repaid = (l.amount_repaid || 0) + (l.interest_repaid || 0);
                                    const outstanding = Math.max(0, (l.total_due || l.outstanding_balance || 0) - total_repaid);
                                    return (
                                      <SelectItem key={l.id} value={l.id}>
                                        {formatCurrency(l.amount)} - {l.guarantor_name} (Due: {formatCurrency(outstanding)})
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Repayment Amount (UGX)</Label>
                              <Input
                                type="number"
                                value={loanRepaymentAmount}
                                onChange={(e) => setLoanRepaymentAmount(e.target.value)}
                                placeholder="0"
                                min="1"
                                max={repayLoanId ? (() => {
                                  const loan = loans.find(l => l.id === repayLoanId);
                                  if (!loan) return 0;
                                  const total_repaid = (loan.amount_repaid || 0) + (loan.interest_repaid || 0);
                                  return Math.max(0, (loan.total_due || loan.outstanding_balance || 0) - total_repaid);
                                })() : 0}
                              />
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-[#5C665D]">You have no active loans to repay.</p>
                        )}
                      </div>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                          <Button
                            type="button"
                            className="flex-1 bg-[#2C5530] hover:bg-[#214024] rounded-full"
                            onClick={() => setDepositPaymentChoiceOpen(true)}
                          >
                            Submit & Pay
                          </Button>
                          <Button
                            type="button"
                            className="flex-1 bg-[#D48C70] hover:bg-[#BD7B60] rounded-full"
                            onClick={() => setDepositPhoneInstructionsOpen(true)}
                          >
                            MTN
                          </Button>
                          <Button
                            type="button"
                            className="flex-1 bg-[#5C665D] hover:bg-[#4A584A] rounded-full text-white"
                            onClick={() => toast.info('Airtel payment coming soon')}
                          >
                            Airtel
                          </Button>
                        </div>
                    </form>
                </DialogContent>
              </Dialog>
              )}

              <Dialog open={loanDialogOpen} onOpenChange={setLoanDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="h-full bg-[#D48C70] hover:bg-[#BD7B60] rounded-xl flex items-center justify-center gap-2 py-6" disabled={!isPremium}>
                    <CreditCard className="w-5 h-5" />
                    <span className="font-semibold">Request Loan</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Request Loan</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">Select a guarantor and submit your loan request</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleLoan} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Amount (UGX)</Label>
                      <Input
                        type="number"
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(e.target.value)}
                        placeholder="600000"
                        required
                        min="1"
                        max={Math.max(0, userMaxLoan - userActiveLoanPrincipal)}
                       />
                      <p className="text-xs text-[#5C665D]">
                        Available: UGX {Number(Math.max(0, userMaxLoan - userActiveLoanPrincipal)).toLocaleString()}
                      </p>
                     </div>
                     <div className="space-y-2">
                      <Label>Guarantor</Label>
                      <select
                        value={loanGuarantor}
                        onChange={(e) => setLoanGuarantor(e.target.value)}
                        className="flex h-10 w-full appearance-none rounded-md border border-[#E8EBE8] bg-white px-3 py-2 text-sm text-[#1E231F] shadow-sm focus:outline-none focus:ring-1 focus:ring-[#2C5530]"
                      >
                        <option value="">Select a guarantor</option>
                        {eligibleGuarantors.map((m) => {
                          const remainingSlots = getRemainingGuaranteeSlots(m);
                          return (
                            <option key={m.id} value={m.id}>
                              {m.name} ({remainingSlots} slot{remainingSlots === 1 ? '' : 's'} left)
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Reason</Label>
                      <Textarea
                        value={loanReason}
                        onChange={(e) => setLoanReason(e.target.value)}
                        placeholder="Reason for loan..."
                      />
                    </div>
                    <Button type="submit" className="w-full bg-[#D48C70] hover:bg-[#BD7B60] rounded-full">
                      Submit Request
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={Boolean(notifyGuarantorDialog)} onOpenChange={(open) => {
                if (!open) setNotifyGuarantorDialog(null);
              }}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Notify guarantor</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">
                      Your loan request has been submitted. Please notify {notifyGuarantorDialog?.name || 'the guarantor'} on WhatsApp to approve it.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div className="rounded-xl border border-[#E8EBE8] bg-[#F5F7F5] p-4 text-sm text-[#1E231F]">
                      <div className="font-medium text-[#2C5530]">Guarantor</div>
                      <div className="mt-1">{notifyGuarantorDialog?.name || 'Guarantor'}</div>
                      <div className="mt-1 text-[#5C665D]">
                        {notifyGuarantorDialog?.phone ? `WhatsApp: ${notifyGuarantorDialog.phone}` : 'Phone unavailable'}
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        className="flex-1 bg-[#25D366] hover:bg-[#1EA852] text-white rounded-full"
                        onClick={() => {
                          if (notifyGuarantorDialog?.url) {
                            window.open(notifyGuarantorDialog.url, '_blank', 'noopener,noreferrer');
                          }
                          setNotifyGuarantorDialog(null);
                        }}
                      >
                        Notify on WhatsApp
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 rounded-full"
                        onClick={() => setNotifyGuarantorDialog(null)}
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={depositPaymentChoiceOpen} onOpenChange={setDepositPaymentChoiceOpen}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Complete your deposit</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">
                      Your deposit will be submitted. Choose whether to continue to the phone payment flow or submit and close.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3 mt-4">
                    <Button
                      type="button"
                      className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full"
                      onClick={async () => {
                        await handleDeposit(null, { openPhoneAfterSubmit: true });
                      }}
                    >
                      Proceed to phone
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-full"
                      onClick={async () => {
                        await handleDeposit(null, { openPhoneAfterSubmit: false });
                      }}
                    >
                      Submit and close
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full rounded-full"
                      onClick={() => setDepositPaymentChoiceOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={depositPhoneInstructionsOpen} onOpenChange={setDepositPhoneInstructionsOpen}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Pay by MTN Mobile Money</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">
                      Send your deposit to the MTN number below.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div className="rounded-xl border border-[#E8EBE8] bg-[#F5F7F5] p-4 text-sm text-[#1E231F]">
                      <div className="text-xs font-medium uppercase text-[#5C665D]">MTN Mobile Money number</div>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <div className="text-xl font-semibold">0776944322</div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText('0776944322');
                              toast.success('MTN number copied');
                            } catch {
                              toast.error('Could not copy the MTN number');
                            }
                          }}
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          Copy number
                        </Button>
                      </div>
                      <div className="mt-2 text-[#5C665D]">Account name: <span className="font-medium text-[#1E231F]">Buttura Isaiah</span></div>
                    </div>
                    <p className="text-sm text-[#5C665D]">
                      Don’t have MTN? Contact the treasurer on WhatsApp to request another way to deposit.
                    </p>
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        className="w-full rounded-full bg-[#2C5530] hover:bg-[#214024]"
                        onClick={() => {
                          window.location.href = 'tel:*165*1#';
                        }}
                      >
                        Continue on phone (*165*1#)
                      </Button>
                      <a
                        href={buildWhatsAppUrl(CONTACT_ADMIN_PHONE, "Hello Treasurer, I don't have MTN. Please give me another option to deposit.")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-medium text-white hover:bg-[#1EA852]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Contact treasurer on WhatsApp
                      </a>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full rounded-full"
                        onClick={() => setDepositPhoneInstructionsOpen(false)}
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={adminLoanDialogOpen} onOpenChange={setAdminLoanDialogOpen}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Add Loan to Member Account</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">
                      Create an approved loan directly for a member account.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAdminCreateLoan} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Member</Label>
                      <Input
                        type="text"
                        value={members.find((m) => m.id === adminLoanDialogOpenMemberId)?.name || ''}
                        disabled
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Amount (UGX)</Label>
                      <Input
                        type="number"
                        value={adminLoanAmount}
                        onChange={(e) => setAdminLoanAmount(e.target.value)}
                        placeholder="50000"
                        required
                        min="1"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Optional Guarantor</Label>
                      <select
                        value={adminLoanGuarantor}
                        onChange={(e) => setAdminLoanGuarantor(e.target.value)}
                        className="flex h-10 w-full appearance-none rounded-md border border-[#E8EBE8] bg-white px-3 py-2 text-sm text-[#1E231F] shadow-sm focus:outline-none focus:ring-1 focus:ring-[#2C5530]"
                      >
                        <option value="no_guarantor">No guarantor</option>
                        {members
                          .filter((m) => m.id !== adminLoanDialogOpenMemberId)
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.membership_type})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Reason</Label>
                      <Textarea
                        value={adminLoanReason}
                        onChange={(e) => setAdminLoanReason(e.target.value)}
                        placeholder="Loan reason..."
                      />
                    </div>
                    <Button type="submit" className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full">
                      Add Loan
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={withdrawalDialogOpen} onOpenChange={setWithdrawalDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="h-full bg-[#5C665D] hover:bg-[#4A584A] rounded-xl flex items-center justify-center gap-2 py-6 text-white">
                    <ArrowDownRight className="w-5 h-5" />
                    <span className="font-semibold">Request Withdrawal</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-['Manrope'] text-[#1E231F]">Request Withdrawal</DialogTitle>
                    <DialogDescription className="text-[#5C665D]">
                      {withdrawalType === 'leaving_group'
                        ? `Full balance including development fund: ${formatCurrency((user?.total_savings || 0) + (user?.development_fund || 0))}`
                        : `Available savings: ${formatCurrency(user?.total_savings)}`}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleWithdrawal} className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Withdrawal Type</Label>
                      <Select value={withdrawalType} onValueChange={selectWithdrawalType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="savings">Regular Withdrawal (Savings only)</SelectItem>
                          <SelectItem value="leaving_group">Leaving Group (All funds)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{withdrawalType === 'leaving_group' ? 'Full Balance (Savings + Development Fund)' : 'Amount (UGX)'}</Label>
                      <Input
                        type="number"
                        value={withdrawalAmount}
                        onChange={(e) => setWithdrawalAmount(e.target.value)}
                        placeholder={withdrawalType === 'leaving_group'
                          ? String(Number(user?.total_savings || 0) + Number(user?.development_fund || 0))
                          : '50000'}
                        required
                        min="1"
                        readOnly={withdrawalType === 'leaving_group'}
                        max={withdrawalType === 'leaving_group'
                          ? (user?.total_savings || 0) + (user?.development_fund || 0)
                          : user?.total_savings || 0}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Reason</Label>
                      <Textarea
                        value={withdrawalReason}
                        onChange={(e) => setWithdrawalReason(e.target.value)}
                        placeholder="Reason for withdrawal..."
                      />
                    </div>
                    {withdrawalType === 'leaving_group' && (
                      <div className="p-3 bg-[#D05A49]/10 rounded-lg text-sm text-[#D05A49]">
                        <DoorOpen className="w-4 h-4 inline mr-2" />
                        Your full balance, including development fund, will be sent to the treasurer for approval after a 60-day notice. You must have no active loans and cannot be guaranteeing another member.
                      </div>
                    )}
                    <Button type="submit" className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full">
                      Submit Request
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

             {/* Recent Activity */}
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-['Manrope'] text-[#1E231F]">My Recent Activity</CardTitle>
                {deposits.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportDepositsPDF(deposits, 'my-activity').catch(() => {})}
                    data-testid="export-activity-pdf"
                    className="border-[#E8EBE8] rounded-full text-xs"
                  >
                    <FileDown className="w-3.5 h-3.5 mr-1" />
                    PDF
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {deposits.filter(d => depositMonthFilter === 'all' || d.month === depositMonthFilter).slice(0, 5).map((d) => {
                    const canDelete = d.status !== 'approved'
                      && (d.user_id === user?.id || isTreasurer);
                    return (
                    <div key={d.id} className="flex items-center justify-between py-3 border-b border-[#E8EBE8] last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#347242]/10 rounded-full flex items-center justify-center">
                          <ArrowUpRight className="w-5 h-5 text-[#347242]" />
                        </div>
                        <div>
                          <p className="font-medium text-[#1E231F]">
                             {d.deposit_type === 'quick_loan_payment'
                               ? 'Quick Loan Repayment'
                               : d.deposit_type === 'development_fee'
                                 ? 'Development Fee'
                                 : d.deposit_type === 'loan_payment'
                                   ? 'Loan Payment'
                                   : 'Savings Deposit'}
                          </p>
                          <p className="text-sm text-[#5C665D]">{d.description || d.month}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-semibold text-[#347242] font-numbers">{formatCurrency(d.amount)}</p>
                          {getStatusBadge(d.status)}
                        </div>
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteRecord('deposits', d.id)}
                            data-testid={`delete-activity-${d.id}`}
                            title="Delete record"
                            className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );})}
                  {deposits.length === 0 && (
                    <p className="text-center text-[#5C665D] py-4">No recent activity</p>
                  )}
                </div>
              </CardContent>
            </Card>
              </>
            )}
          </div>
        )}

        {/* Deposits Tab */}
        {activeTab === 'deposits' && (
          <div className="space-y-6 animate-fade-in" data-testid="deposits-tab">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Deposits</h2>
                <Select value={depositMonthFilter} onValueChange={setDepositMonthFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="All months" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All months</SelectItem>
                    {[...new Set(deposits.map(d => d.month).filter(Boolean))].sort().reverse().map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                {deposits.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => exportDepositsPDF(deposits).catch(() => {})}
                    data-testid="export-deposits-pdf"
                    className="border-[#E8EBE8] rounded-full"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                )}
                {!isTreasurer && (
                 <Dialog open={depositDialogOpen} onOpenChange={setDepositDialogOpen}>
                   <DialogTrigger asChild>
                     <Button className="bg-[#2C5530] hover:bg-[#214024] rounded-full">
                       <Plus className="w-4 h-4 mr-2" />
                       New Deposit
                     </Button>
                   </DialogTrigger>
                   <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-['Manrope'] text-[#1E231F]">New Deposit</DialogTitle>
                      <DialogDescription className="text-[#5C665D]">{isTreasurer ? 'Submit a deposit request. Development fees can be added manually or applied automatically on savings approval.' : 'Submit a savings deposit request; development fees are applied automatically on approval'}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleDeposit} className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label>Deposit Type</Label>
                         <Select value={depositType} onValueChange={setDepositType}>
                           <SelectTrigger>
                             <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="savings">Savings</SelectItem>
                             <SelectItem value="development_fee">Development Fee</SelectItem>
                           </SelectContent>
                         </Select>
                      </div>
                      {depositType === 'savings' && targetMembershipType === 'premium' && (
                        <div className="space-y-2">
                          <Label>Months to save for</Label>
                          <Select value={String(depositSavingsMonths)} onValueChange={(value) => setDepositSavingsMonths(Number(value))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {[1,2,3,4,5,6,7,8,9,10,11,12].map((months) => (
                                <SelectItem key={months} value={String(months)}>{months} {months === 1 ? 'month' : 'months'}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-[#5C665D]">Premium members can prepay savings for future months. Savings are applied automatically to active auto-loans first; any remainder is credited to savings.</p>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label>Amount (UGX)</Label>
                        <Input
                          type="number"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          placeholder={depositType === 'development_fee' ? '3000' : '500'}
                          required
                          min={depositType === 'development_fee' ? '3000' : '1'}
                        />
                        {depositType === 'development_fee' && (
                          <p className="text-xs text-[#5C665D]">Minimum UGX 3,000. Pay missed months together; this request needs treasurer approval.</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea
                          value={depositDescription}
                          onChange={(e) => setDepositDescription(e.target.value)}
                          placeholder="Optional description..."
                        />
                        </div>
                        {depositType === 'savings' && new Date().getDate() > 10 && (
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={depositDeductLateFee}
                              onCheckedChange={setDepositDeductLateFee}
                            />
                            <span className="text-sm text-[#5C665D]">
                              Deduct any applicable late fee from this savings deposit
                            </span>
                          </div>
                        )}
                        {depositType === 'loan_payment' && (
                          <div className="space-y-3 p-3 bg-[#FAFAF8] rounded-lg border border-[#E8EBE8]">
                            <p className="text-xs text-[#5C665D]">Outstanding loan balance: {formatCurrency(userLoanBalance)}</p>
                            {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).length > 0 ? (
                              <>
                                <div className="space-y-2">
                                  <Label>Select Loan</Label>
                                  <Select value={repayLoanId} onValueChange={setRepayLoanId}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a loan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).map((l) => {
                                        const outstanding = Math.max(0, getLoanDisplayBalance(l));
                                        return (
                                          <SelectItem key={l.id} value={l.id}>
                                            {formatCurrency(l.amount)} - {l.guarantor_name} (Due: {formatCurrency(outstanding)})
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Repayment Amount (UGX)</Label>
                                  <Input
                                    type="number"
                                    value={loanRepaymentAmount}
                                    onChange={(e) => setLoanRepaymentAmount(e.target.value)}
                                    placeholder="0"
                                    min="1"
                                    max={repayLoanId ? (() => {
                                      const loan = loans.find(l => l.id === repayLoanId);
                                      if (!loan) return 0;
                                      return Math.max(0, getLoanDisplayBalance(loan));
                                    })() : 0}
                                  />
                                </div>
                              </>
                            ) : (
                              <p className="text-xs text-[#5C665D]">You have no active loans to repay.</p>
                            )}
                          </div>
                        )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          type="button"
                          className="flex-1 bg-[#2C5530] hover:bg-[#214024] rounded-full"
                          onClick={() => setDepositPaymentChoiceOpen(true)}
                        >
                          Submit & Pay
                        </Button>
                        <Button
                          type="button"
                          className="flex-1 bg-[#D48C70] hover:bg-[#BD7B60] rounded-full"
                          onClick={() => setDepositPhoneInstructionsOpen(true)}
                        >
                          MTN
                        </Button>
                        <Button
                          type="button"
                          className="flex-1 bg-[#5C665D] hover:bg-[#4A584A] rounded-full text-white"
                          onClick={() => toast.info('Airtel payment coming soon')}
                        >
                          Airtel
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
                )}
              </div>
            </div>
            
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
<thead>
                       <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D] whitespace-nowrap w-10">
                           <Checkbox
                             checked={deposits.some((d) => !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved'))
                               && deposits.filter((d) => !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved'))
                                 .every((d) => selectedFinancialDeposits.has(d.id))}
                             onCheckedChange={(checked) => handleSelectAllFinancialDeposits(checked)}
                           />
                         </th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Member</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Type</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Late Fee</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                       </tr>
                     </thead>
                     <tbody>
                       {deposits.filter(d => depositMonthFilter === 'all' || d.month === depositMonthFilter).map((d) => {
                         const canDelete = !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved')
                           && (d.user_id === user?.id || isTreasurer);
                         return (
                           <tr key={d.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                             <td className="py-4 px-6 text-[#1E231F] whitespace-nowrap">
                               <Checkbox
                                 checked={selectedFinancialDeposits.has(d.id)}
                                 onCheckedChange={(checked) => handleToggleFinancialDeposit(d.id)}
                                 disabled={d.deposit_type === 'quick_loan_payment' && d.status === 'approved'}
                               />
                             </td>
                          <td className="py-4 px-6 text-[#1E231F]">
                            {d.user_name || '-'}
                          </td>
                          <td className="py-4 px-6 text-[#1E231F]">
                            {d.deposit_type === 'quick_loan_payment'
                              ? 'Quick Loan Repayment'
                              : d.deposit_type === 'development_fee'
                                ? 'Development'
                                : d.deposit_type === 'loan_payment'
                                  ? 'Loan Payment'
                                  : 'Savings'}
                          </td>
                          <td className="py-4 px-6 font-semibold text-[#347242] font-numbers">
                            {formatCurrency(d.amount)}
                          </td>
                          <td className="py-4 px-6 text-[#D05A49] font-numbers">
                            {d.late_fee > 0 ? formatCurrency(d.late_fee) : '-'}
                          </td>
                          <td className="py-4 px-6">{getStatusBadge(d.status)}</td>
                          <td className="py-4 px-6">
                            {canDelete ? (
                              <button
                                onClick={() => handleDeleteRecord('deposits', d.id)}
                                data-testid={`delete-deposit-${d.id}`}
                                title="Delete record"
                                className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-[#5C665D] text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                  {deposits.length === 0 && (
                    <p className="text-center text-[#5C665D] py-8">No deposits yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Loans Tab */}
        {activeTab === 'loans' && (
          <div className="space-y-6 animate-fade-in" data-testid="loans-tab">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Loans</h2>
              <div className="flex items-center gap-2">
                {loans.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => exportLoansPDF(loans).catch(() => {})}
                    data-testid="export-loans-pdf"
                    className="border-[#E8EBE8] rounded-full"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                )}
                {isPremium && (
                  <Dialog open={loanDialogOpen} onOpenChange={setLoanDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-[#D48C70] hover:bg-[#BD7B60] rounded-full">
                        <Plus className="w-4 h-4 mr-2" />
                        Request Loan
                      </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-['Manrope'] text-[#1E231F]">Request Loan</DialogTitle>
                      <DialogDescription className="text-[#5C665D]">Select a guarantor and submit your loan request</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleLoan} className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label>Amount (UGX)</Label>
                        <Input
                          type="number"
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(e.target.value)}
                          placeholder="600000"
                          required
                          min="1"
                          max={Math.max(0, userMaxLoan - userActiveLoanPrincipal)}
                        />
                        <p className="text-xs text-[#5C665D]">
                          Available: UGX {Number(Math.max(0, userMaxLoan - userActiveLoanPrincipal)).toLocaleString()}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label>Guarantor</Label>
                        <select
                          value={loanGuarantor}
                          onChange={(e) => setLoanGuarantor(e.target.value)}
                          className="flex h-10 w-full appearance-none rounded-md border border-[#E8EBE8] bg-white px-3 py-2 text-sm text-[#1E231F] shadow-sm focus:outline-none focus:ring-1 focus:ring-[#2C5530]"
                        >
                          <option value="">Select a guarantor</option>
                          {eligibleGuarantors.map((m) => {
                            const remainingSlots = getRemainingGuaranteeSlots(m);
                            return (
                              <option key={m.id} value={m.id}>
                                {m.name} ({remainingSlots} slot{remainingSlots === 1 ? '' : 's'} left)
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                          value={loanReason}
                          onChange={(e) => setLoanReason(e.target.value)}
                          placeholder="Reason for loan..."
                        />
                      </div>
                      <Button type="submit" className="w-full bg-[#D48C70] hover:bg-[#BD7B60] rounded-full">
                        Submit Request
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
                )}
              </div>
            </div>

            {user?.member_code && (              <Card className="bg-[#ECF8E9] border border-[#2C5530]/20">
                <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1E231F]">My Member Code</p>
                    <p className="text-xs text-[#5C665D]">Use this as officer/member code for quick loans.</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(user.member_code);
                        setCopiedMemberCode(true);
                        setTimeout(() => setCopiedMemberCode(false), 1500);
                      } catch {
                        toast.error('Failed to copy member code');
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#2C5530]/30 bg-white px-3 py-1.5 text-sm font-mono font-semibold text-[#2C5530] hover:bg-[#2C5530]/10"
                  >
                    <span>{user.member_code}</span>
                    {copiedMemberCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </CardContent>
              </Card>
            )}

            {/* Loans awaiting MY guarantor approval */}
            {pendingGuarantorLoans.length > 0 && (
              <Card className="bg-[#D48C70]/10 border border-[#D48C70]/30" data-testid="guarantor-pending-section">
                <CardHeader>
                  <CardTitle className="text-[#1E231F] flex items-center gap-2 text-lg">
                    <UserCheck className="w-5 h-5 text-[#D48C70]" />
                    Awaiting Your Guarantor Approval
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingGuarantorLoans.map((l) => (
                    <div key={l.id} className="bg-white p-4 rounded-xl border border-[#E8EBE8]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#1E231F]">{l.user_name}</p>
                          <p className="text-sm text-[#5C665D]">
                            Amount: <span className="font-bold text-[#D48C70]">{formatCurrency(l.amount)}</span>
                            {' • '}
                            Total Due: <span className="font-bold">{formatCurrency(l.total_due || l.outstanding_balance || l.initial_total_due || l.amount * 1.03)}</span>
                          </p>
                          {l.reason && <p className="text-xs text-[#5C665D] mt-1 italic">"{l.reason}"</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleGuarantorApproval(l.id, true)}
                            data-testid={`guarantor-approve-${l.id}`}
                            className="bg-[#347242] hover:bg-[#2C5530] rounded-full"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleGuarantorApproval(l.id, false)}
                            data-testid={`guarantor-reject-${l.id}`}
                            variant="outline"
                            className="border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 rounded-full"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {!isPremium && (
              <Card className="bg-[#E8B25C]/10 border border-[#E8B25C]/30">
                <CardContent className="p-4 flex items-center gap-3">
                  <Crown className="w-5 h-5 text-[#E8B25C]" />
                  <p className="text-[#1E231F]">
                    Only premium members can request loans. Save UGX 55,000 to become premium.
                  </p>
                </CardContent>
              </Card>
            )}
            
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
                     <thead>
                       <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Member</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Guarantor</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Interest</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Total Due</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                       </tr>
                     </thead>
                      <tbody>
                        {loans.map((l) => {
                          const guarantor = members.find(m => m.id === l.guarantor_id);
                          const isMyLoan = l.user_id === user?.id;
                          const showNotifyGuarantor = isMyLoan && l.status === 'pending_guarantor' && guarantor?.phone;
                          const waUrl = showNotifyGuarantor ? buildWhatsAppUrl(
                            guarantor.phone,
                            `Hi ${l.guarantor_name}, I (${user?.name}) have requested a UGX ${Number(l.amount).toLocaleString()} loan on Class One Savings with you as my guarantor. Total due will be UGX ${Number(getLoanDisplayBalance(l)).toLocaleString()} (3% interest). Please log in at ${window.location.origin} to approve or reject. Thank you!`
                          ) : null;
                          return (
                          <tr key={l.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                            <td className="py-4 px-6 text-[#1E231F]">
                              {new Date(l.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-6 text-[#1E231F]">
                              {l.auto_created ? (l.loan_name || `Auto-Loan ${l.month || ''}`) : (l.user_name || '-')}
                            </td>
                            <td className="py-4 px-6 font-semibold text-[#D48C70] font-numbers">
                              {formatCurrency(l.amount)}
                            </td>
                            <td className="py-4 px-6 text-[#1E231F]">
                              <div className="flex items-center gap-1">
                                <UserCheck className="w-4 h-4 text-[#5C665D]" />
                                {l.guarantor_name}
                              </div>
                            </td>
                            <td className="py-4 px-6 text-[#5C665D] font-numbers">
                              {l.current_interest ? formatCurrency(l.current_interest) : '-'}
                              {l.months_elapsed > 4 && (
                                <span className="text-[#D05A49] text-xs ml-1">(5%)</span>
                              )}
                            </td>
                            <td className="py-4 px-6 font-semibold text-[#1E231F] font-numbers">
                              {formatCurrency(getLoanDisplayBalance(l))}
                            </td>
                            <td className="py-4 px-6">{getStatusBadge(l.status)}</td>
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-2">
                                {showNotifyGuarantor ? (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    data-testid={`whatsapp-notify-${l.id}`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#25D366] text-white text-xs font-medium hover:bg-[#1EA852] transition-colors"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    Notify
                                  </a>
                                ) : null}
                                {(l.user_id === user?.id || isTreasurer) && (
                                  <button
                                    onClick={() => handleDeleteRecord('loans', l.id)}
                                    data-testid={`delete-loan-${l.id}`}
                                    title="Delete record"
                                    className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {!showNotifyGuarantor && !(l.user_id === user?.id || isTreasurer) && (
                                  <span className="text-[#5C665D] text-xs">-</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );})}
                      </tbody>
                  </table>
                  {loans.length === 0 && (
                    <p className="text-center text-[#5C665D] py-8">No loans yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Withdrawals Tab */}
        {activeTab === 'withdrawals' && (
          <div className="space-y-6 animate-fade-in" data-testid="withdrawals-tab">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Withdrawals</h2>
              <div className="flex items-center gap-2">
                {withdrawals.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => exportWithdrawalsPDF(withdrawals).catch(() => {})}
                    data-testid="export-withdrawals-pdf"
                    className="border-[#E8EBE8] rounded-full"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                )}
                 <Dialog open={withdrawalDialogOpen} onOpenChange={setWithdrawalDialogOpen}>
                   <DialogTrigger asChild>
                      <Button className="bg-[#5C665D] hover:bg-[#4A584A] rounded-full text-white">
                        <Plus className="w-4 h-4 mr-2" />
                        Request Withdrawal
                      </Button>
                   </DialogTrigger>
                   <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-['Manrope'] text-[#1E231F]">Request Withdrawal</DialogTitle>
                      <DialogDescription className="text-[#5C665D]">
                        {withdrawalType === 'leaving_group'
                          ? `Full balance including development fund: ${formatCurrency((user?.total_savings || 0) + (user?.development_fund || 0))}`
                          : `Available savings: ${formatCurrency(user?.total_savings)}`}
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleWithdrawal} className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label>Withdrawal Type</Label>
                        <Select value={withdrawalType} onValueChange={selectWithdrawalType}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="savings">Regular Withdrawal (Savings only)</SelectItem>
                            <SelectItem value="leaving_group">Leaving Group (All funds)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>{withdrawalType === 'leaving_group' ? 'Full Balance (Savings + Development Fund)' : 'Amount (UGX)'}</Label>
                        <Input
                          type="number"
                          value={withdrawalAmount}
                          onChange={(e) => setWithdrawalAmount(e.target.value)}
                          placeholder={withdrawalType === 'leaving_group'
                            ? String(Number(user?.total_savings || 0) + Number(user?.development_fund || 0))
                            : '50000'}
                          required
                          min="1"
                          readOnly={withdrawalType === 'leaving_group'}
                          max={withdrawalType === 'leaving_group'
                            ? (user?.total_savings || 0) + (user?.development_fund || 0)
                            : user?.total_savings || 0}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                          value={withdrawalReason}
                          onChange={(e) => setWithdrawalReason(e.target.value)}
                          placeholder="Reason for withdrawal..."
                        />
                      </div>
                      {withdrawalType === 'leaving_group' && (
                        <div className="p-3 bg-[#D05A49]/10 rounded-lg text-sm text-[#D05A49]">
                          <DoorOpen className="w-4 h-4 inline mr-2" />
                          Your full balance, including development fund, will be sent to the treasurer for approval after a 60-day notice. You must have no active loans and cannot be guaranteeing another member.
                        </div>
                      )}
                      <Button type="submit" className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full">
                        Submit Request
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Type</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Reason</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdrawals.map((w) => {
                        const canDelete = w.user_id === user?.id || isTreasurer;
                        return (
                        <tr key={w.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                          <td className="py-4 px-6 text-[#1E231F]">
                            {new Date(w.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-6 font-semibold text-[#D05A49] font-numbers">
                            {formatCurrency(w.amount)}
                          </td>
                          <td className="py-4 px-6 text-[#1E231F]">
                            {w.withdrawal_type === 'leaving_group' ? 'Leaving Group' : 'Regular'}
                          </td>
                          <td className="py-4 px-6 text-[#5C665D]">{w.reason || '-'}</td>
                          <td className="py-4 px-6">
                            {getStatusBadge(w.status)}
                            {getWithdrawalNoticeText(w) && (
                              <p className="mt-1 text-xs text-[#5C665D]">{getWithdrawalNoticeText(w)}</p>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            {w.status === 'waiting_period' && w.user_id === user?.id ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleCancelWithdrawalNotice(w.id)}
                                className="border-[#D05A49]/50 text-[#A34E36] hover:bg-[#D05A49]/10"
                              >
                                Cancel
                              </Button>
                            ) : canDelete ? (
                              <button
                                onClick={() => handleDeleteRecord('withdrawals', w.id)}
                                data-testid={`delete-withdrawal-${w.id}`}
                                title="Delete record"
                                className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-[#5C665D] text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                  {withdrawals.length === 0 && (
                    <p className="text-center text-[#5C665D] py-8">No withdrawals yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && (
          <div className="space-y-6 animate-fade-in" data-testid="members-tab">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Members</h2>
              <div className="flex items-center gap-2 text-sm text-[#5C665D]">
                <Users className="w-4 h-4" />
                {members.length} members
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {members.map((m) => (
                <Card key={m.id} className="bg-white border border-[#E8EBE8] shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 bg-[#2C5530]/10 rounded-full flex items-center justify-center">
                        {m.profile_picture_url ? (
                          <img
                            src={resolveImageUrl(m.profile_picture_url, API_URL)}
                            alt={`${m.name || 'Member'} profile`}
                            className="h-full w-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-lg font-bold text-[#2C5530]">
                            {m.name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        )}
                      </div>
                      <Badge
                        className={
                          m.membership_type === 'premium'
                            ? 'bg-[#2C5530]/10 text-[#2C5530]'
                            : 'bg-[#5C665D]/10 text-[#5C665D]'
                        }
                      >
                        {m.membership_type}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-[#1E231F] mb-1">
                      <VerifiedMemberName name={m.name} verified={m.is_verified} />
                    </h3>
                    <p className="text-sm text-[#5C665D] mb-1">
                      {getRoleLabel(m.role)} • {m.phone || 'No phone'}
                    </p>
                    {m.patron?.name && (
                      <p className="text-xs text-[#5C665D] mb-1">
                        Patron: <span className="font-medium text-[#1E231F]">{m.patron.name}</span>
                      </p>
                    )}
                    <div className="pt-3 border-t border-[#E8EBE8] grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs text-[#5C665D]">Savings</p>
                        <p className="text-sm font-bold text-[#347242] font-numbers">
                          {formatCurrency(m.total_savings)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#5C665D]">Dev Fund</p>
                        <p className="text-sm font-bold text-[#D48C70] font-numbers">
                          {formatCurrency(m.development_fund)}
                        </p>
                      </div>
                    </div>
                    {(isAdmin || isTreasurer) && m.id !== user?.id && (
                      <div className="space-y-2">
                        {isTreasurer && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full border-[#2C5530]/30 text-[#2C5530] hover:bg-[#2C5530]/10"
                            onClick={() => handleOpenDepositForMember(m.id)}
                          >
                            <ArrowUpRight className="mr-2 h-4 w-4" />
                            Record Deposit
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleOpenAdminLoanForMember(m.id)}
                        >
                          Add Loan
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Dialog open={depositDialogOpen} onOpenChange={setDepositDialogOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-['Manrope'] text-[#1E231F]">
                    {targetDepositMember ? `Record deposit for ${targetDepositMember.name}` : 'New Deposit'}
                  </DialogTitle>
                  <DialogDescription className="text-[#5C665D]">
                    {targetDepositMember
                      ? "The deposit will be credited directly to this member's account without approval."
                      : 'Submit a savings deposit request; development fees are applied automatically on approval.'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleDeposit} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Deposit Type</Label>
                      <Select value={depositType} onValueChange={setDepositType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                         <SelectContent>
                           <SelectItem value="savings">Savings</SelectItem>
                           <SelectItem value="development_fee">Development Fee</SelectItem>
                           <SelectItem value="loan_payment">Pay Back Loan</SelectItem>
                         </SelectContent>
                      </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Amount (UGX)</Label>
                    <Input
                      type="number"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder={depositType === 'development_fee' ? '3000' : '500'}
                      required
                      min={depositType === 'development_fee' ? '3000' : '1'}
                    />
                    {depositType === 'development_fee' && (
                      <p className="text-xs text-[#5C665D]">Minimum UGX 3,000. Pay missed months together; this request needs treasurer approval.</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={depositDescription}
                      onChange={(e) => setDepositDescription(e.target.value)}
                      placeholder="Optional description..."
                    />
                   </div>
                    {depositType === 'savings' && new Date().getDate() > 10 && (
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={depositDeductLateFee}
                          onCheckedChange={setDepositDeductLateFee}
                        />
                        <span className="text-sm text-[#5C665D]">
                          Deduct any applicable late fee from this savings deposit
                        </span>
                      </div>
                    )}
                    {depositType === 'loan_payment' && (
                      <div className="space-y-3 p-3 bg-[#FAFAF8] rounded-lg border border-[#E8EBE8]">
                        <p className="text-xs text-[#5C665D]">Outstanding loan balance: {formatCurrency(userLoanBalance)}</p>
                        {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).length > 0 ? (
                          <>
                            <div className="space-y-2">
                              <Label>Select Loan</Label>
                              <Select value={repayLoanId} onValueChange={setRepayLoanId}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a loan" />
                                </SelectTrigger>
                                <SelectContent>
                                  {loans.filter(l => l.user_id === user?.id && l.status === 'approved' && !l.repaid).map((l) => {
                                    const total_repaid = (l.amount_repaid || 0) + (l.interest_repaid || 0);
                                    const outstanding = Math.max(0, (l.total_due || l.outstanding_balance || 0) - total_repaid);
                                    return (
                                      <SelectItem key={l.id} value={l.id}>
                                        {formatCurrency(l.amount)} - {l.guarantor_name} (Due: {formatCurrency(outstanding)})
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Repayment Amount (UGX)</Label>
                              <Input
                                type="number"
                                value={loanRepaymentAmount}
                                onChange={(e) => setLoanRepaymentAmount(e.target.value)}
                                placeholder="0"
                                min="1"
                                max={repayLoanId ? (() => {
                                  const loan = loans.find(l => l.id === repayLoanId);
                                  if (!loan) return 0;
                                  const total_repaid = (loan.amount_repaid || 0) + (loan.interest_repaid || 0);
                                  return Math.max(0, (loan.total_due || loan.outstanding_balance || 0) - total_repaid);
                                })() : 0}
                              />
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-[#5C665D]">You have no active loans to repay.</p>
                        )}
                      </div>
                    )}
                    {isDirectMemberDeposit ? (
                      <Button type="submit" className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full">
                        Record Deposit
                      </Button>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          type="button"
                          className="flex-1 bg-[#2C5530] hover:bg-[#214024] rounded-full"
                          onClick={() => setDepositPaymentChoiceOpen(true)}
                        >
                          Submit & Pay
                        </Button>
                        <Button
                          type="button"
                          className="flex-1 bg-[#D48C70] hover:bg-[#BD7B60] rounded-full"
                          onClick={() => setDepositPhoneInstructionsOpen(true)}
                        >
                          MTN
                        </Button>
                        <Button
                          type="button"
                          className="flex-1 bg-[#5C665D] hover:bg-[#4A584A] rounded-full text-white"
                          onClick={() => toast.info('Airtel payment coming soon')}
                        >
                          Airtel
                        </Button>
                      </div>
                    )}
                </form>
              </DialogContent>
            </Dialog>
            )}

            <Dialog open={adminLoanDialogOpen} onOpenChange={setAdminLoanDialogOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-['Manrope'] text-[#1E231F]">Add Loan to Member Account</DialogTitle>
                  <DialogDescription className="text-[#5C665D]">
                    Create an approved loan directly for a member account.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAdminCreateLoan} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Member</Label>
                    <Input
                      type="text"
                      value={members.find((m) => m.id === adminLoanDialogOpenMemberId)?.name || ''}
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Amount (UGX)</Label>
                    <Input
                      type="number"
                      value={adminLoanAmount}
                      onChange={(e) => setAdminLoanAmount(e.target.value)}
                      placeholder="50000"
                      required
                      min="1"
                    />
                    <p className="text-xs text-[#6B7C61]">Max: UGX {adminMemberMaxLoan.toLocaleString()} ({rules?.max_loan_amount?.toLocaleString()} × {adminMemberSlotCount} slot{adminMemberSlotCount === 1 ? '' : 's'})</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Optional Guarantor</Label>
                    <Select value={adminLoanGuarantor} onValueChange={setAdminLoanGuarantor}>
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no_guarantor">No guarantor</SelectItem>
                        {members
                          .filter((m) => m.id !== adminLoanDialogOpenMemberId)
                          .filter((m) => getRemainingGuaranteeSlots(m) > 0)
                          .map((m) => {
                            const remainingSlots = getRemainingGuaranteeSlots(m);
                            return (
                              <SelectItem key={m.id} value={m.id}>
                                {m.name} ({remainingSlots} slot{remainingSlots === 1 ? '' : 's'} left)
                              </SelectItem>
                            );
                          })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Reason</Label>
                    <Textarea
                      value={adminLoanReason}
                      onChange={(e) => setAdminLoanReason(e.target.value)}
                      placeholder="Loan reason..."
                    />
                  </div>
                  <Button type="submit" className="w-full bg-[#2C5530] hover:bg-[#214024] rounded-full">
                    Add Loan
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-6 animate-fade-in" data-testid="projects-tab">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Member Projects</h2>
                <p className="text-sm text-[#5C665D] max-w-2xl">
                  Submit project ideas, rate them with stars, and add comments. The top-rated project will be implemented next year.
                </p>
              </div>
              <Badge className="bg-[#2C5530]/10 text-[#2C5530]">Members only</Badge>
            </div>

            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-[#1E231F]">Submit a project</h3>
                <form onSubmit={handleCreateProject} className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="project-title">Project title</Label>
                      <Input
                        id="project-title"
                        value={projectTitle}
                        onChange={(e) => setProjectTitle(e.target.value)}
                        placeholder="Project name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="project-category">Category</Label>
                      <Input
                        id="project-category"
                        value={projectCategory}
                        onChange={(e) => setProjectCategory(e.target.value)}
                        placeholder="Optional category"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="project-description">Description</Label>
                    <Textarea
                      id="project-description"
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Describe the project..."
                      rows={4}
                    />
                  </div>
                  <Button type="submit" className="bg-[#2C5530] hover:bg-[#214024] rounded-full">
                    Submit Project
                  </Button>
                </form>
              </CardContent>
            </Card>

            {projects.length === 0 ? (
              <Card className="bg-[#FAFAF8] border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6 text-[#5C665D]">
                  No projects have been submitted yet. Be the first to share an idea.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {projects.map((project) => {
                  const projectStyle = getProjectStyle(project);
                  const ProjectIcon = projectStyle.icon;

                  return (
                    <Card
                      key={project.id}
                      className={`group relative overflow-hidden rounded-2xl border shadow-[0_10px_30px_-18px_rgba(44,85,48,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${projectStyle.card} ${projectStyle.darkCard}`}
                    >
                      <div className={`relative overflow-hidden bg-gradient-to-br px-4 py-3.5 ${projectStyle.header} ${projectStyle.darkHeader}`}>
                        <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full border-[10px] border-[#2C5530]/10 dark:border-[#B9D9BB]/10" />
                        <div className="absolute -bottom-10 right-20 h-20 w-20 rounded-full bg-[#2C5530]/10 dark:bg-[#B9D9BB]/10" />
                        <div className="relative flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ${projectStyle.accent} ${projectStyle.darkAccent}`}>
                              <ProjectIcon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                              <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${projectStyle.eyebrow}`}>{projectStyle.label}</p>
                              <p className="mt-0.5 text-xs font-medium text-[#4B554C] dark:text-[#D1DDD2]">A vision shared by our community</p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-[#2C5530]/10 bg-[#F7FAF4]/80 px-3 py-1 text-xs font-bold text-[#1E231F] dark:border-[#B9D9BB]/15 dark:bg-[#202C23]/80 dark:text-[#E7F0E8]">
                            Idea #{String(project.id).slice(-4)}
                          </span>
                        </div>
                      </div>
                      <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2C5530]/10 text-[#2C5530] dark:bg-[#2C5530]/25 dark:text-[#A8D5A6]">
                              <Lightbulb className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              {project.category && (
                                <span className="mb-1 inline-block rounded-full bg-[#F0F6F2] px-2.5 py-1 text-xs font-semibold text-[#2C5530] dark:bg-[#2C5530]/25 dark:text-[#A8D5A6]">
                                  {project.category}
                                </span>
                              )}
                              <h3 className="break-words text-lg font-bold leading-snug text-[#1E231F] sm:text-xl">{project.title}</h3>
                              <p className="mt-1 text-sm text-[#5C665D]">Proposed by {project.author_name}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <div className="flex items-center gap-1.5 rounded-xl bg-[#FFF7E8] px-2.5 py-1.5 text-[#805B16] dark:bg-[#493A20] dark:text-[#F5C572]">
                              <span className="text-base leading-none" aria-hidden="true">★</span>
                              <span className="text-sm font-bold">{project.average_rating?.toFixed(1) || '0.0'}</span>
                              <span className="text-xs text-[#806126] dark:text-[#F5C572]">/ 5</span>
                            </div>
                            <span className="text-xs text-[#5C665D]">
                              {project.rating_count || 0} {(project.rating_count || 0) === 1 ? 'review' : 'reviews'}
                            </span>
                            {isAdmin && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteProject(project.id)}
                                className="mt-1 h-8 border-[#D05A49] px-2.5 text-xs text-[#D05A49] hover:bg-[#D05A49]/10"
                              >
                                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                Delete
                              </Button>
                            )}
                          </div>
                        </div>

                        <p className="min-h-12 whitespace-pre-line break-words rounded-xl bg-[#F7FAF7] p-3.5 text-sm leading-relaxed text-[#4B554C] dark:bg-[#262D28] dark:text-[#C3CCC4]">
                          {project.description || 'No description provided.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C665D]">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {new Date(project.created_at).toLocaleDateString()}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {project.comments?.length || 0} comments
                          </span>
                        </div>

                        <div className="rounded-xl border border-[#2C5530]/10 bg-[#F7FCF4]/70 p-3 dark:border-[#B9D9BB]/10 dark:bg-[#18231B]/60">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1E231F]">Rate this project</p>
                            <div className="flex items-center" role="group" aria-label={`Rate ${project.title}`}>
                              {[1, 2, 3, 4, 5].map((value) => (
                                <button
                                  key={value}
                                  type="button"
                                  onClick={() => handleRateProject(project.id, value)}
                                  disabled={Boolean(projectRatingSubmitting[project.id])}
                                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-2xl transition-colors hover:bg-[#FFF7E8] hover:text-[#D49B34] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#493A20] ${
                                    value <= (project.average_rating || 0)
                                      ? 'text-[#D49B34]'
                                      : 'text-[#D8DED8] dark:text-[#59635A]'
                                  }`}
                                  aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
                                  title={`Rate ${value} star${value === 1 ? '' : 's'}`}
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3 border-t border-[#2C5530]/15 pt-4 dark:border-[#B9D9BB]/15">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-[#1E231F]">Discussion</p>
                            {project.comments?.length > 5 && (
                              <p className="text-xs text-[#5C665D]">Latest 5 comments</p>
                            )}
                          </div>
                          {(project.comments || []).slice(0, 5).length > 0 ? (
                            <div className="space-y-2">
                              {(project.comments || []).slice(0, 5).map((comment) => (
                                <div key={comment.id} className="rounded-xl border border-[#E8EBE8] bg-[#FAFAF8] p-3 dark:border-[#343B36] dark:bg-[#262D28]">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-sm font-semibold text-[#1E231F]">{comment.user_name}</p>
                                    <div className="flex shrink-0 items-center gap-2">
                                      <p className="text-xs text-[#5C665D]">{new Date(comment.created_at).toLocaleDateString()}</p>
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteProjectComment(project.id, comment.id)}
                                          className="rounded-full p-1 text-[#D05A49] transition-colors hover:bg-[#D05A49]/10"
                                          aria-label={`Delete comment by ${comment.user_name}`}
                                          title="Delete comment"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-[#5C665D]">{comment.comment || 'No comment provided.'}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-xl bg-[#F7FAF7] px-3 py-2.5 text-sm text-[#5C665D] dark:bg-[#262D28]">
                              No comments yet. Start the discussion.
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`comment-${project.id}`}>Add your comment</Label>
                          <div className="flex items-end gap-2">
                            <Textarea
                              id={`comment-${project.id}`}
                              value={projectCommentText[project.id] || ''}
                              onChange={(e) => setProjectCommentText((prev) => ({ ...prev, [project.id]: e.target.value }))}
                              rows={2}
                              placeholder="Share feedback or suggestions..."
                              className="min-h-11 flex-1 resize-y"
                            />
                            <Button
                              type="button"
                              className="shrink-0 rounded-full bg-[#2C5530] hover:bg-[#214024]"
                              onClick={() => handleSubmitProjectComment(project.id)}
                              disabled={Boolean(projectCommentSubmitting[project.id])}
                            >
                              {projectCommentSubmitting[project.id] ? 'Posting...' : 'Post'}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Group Rules inside Members */}
        {(activeTab === 'members' || activeTab === 'rules') && (
          <div className="space-y-6 animate-fade-in" data-testid="rules-tab">
            <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Group Rules</h2>
            
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {rules?.rules?.map((rule, index) => (
                    <div key={index} className="flex items-start gap-3 pb-4 border-b border-[#E8EBE8] last:border-0 last:pb-0">
                      <div className="w-8 h-8 bg-[#2C5530]/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-[#2C5530]">{index + 1}</span>
                      </div>
                      <p className="text-[#1E231F]">{rule}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-[#2C5530]/5 border border-[#2C5530]/20">
                <CardContent className="p-4 text-center">
                  <Calendar className="w-8 h-8 text-[#2C5530] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Year End Date</p>
                  <p className="font-bold text-[#1E231F]">{rules?.year_end_date}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#D48C70]/5 border border-[#D48C70]/20">
                <CardContent className="p-4 text-center">
                  <CreditCard className="w-8 h-8 text-[#D48C70] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Max Loan</p>
                  <p className="font-bold text-[#1E231F]">{formatCurrency(userMaxLoan)}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#347242]/5 border border-[#347242]/20">
                <CardContent className="p-4 text-center">
                  <PiggyBank className="w-8 h-8 text-[#347242] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Monthly Deposit</p>
                  <p className="font-bold text-[#1E231F]">{formatCurrency(rules?.monthly_savings)}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Marketplace Tab */}
        {activeTab === 'marketplace' && (
          <div className="space-y-6 animate-fade-in" data-testid="marketplace-tab">
            {!isSellerMember && (
              <Card className="bg-white border border-[#E8EBE8] shadow-sm" data-testid="buyer-orders">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#2C5530]" />
                    My orders
                  </CardTitle>
                  <CardDescription>
                    Track each purchase, download its receipt, or ask the seller for an update.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {buyerOrders.length === 0 ? (
                    <p className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-5 text-sm text-[#5C665D]">
                      You have not placed any orders while signed in.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {buyerOrders.map((order) => {
                        const tracking = describeOrderTracking(order);
                        const items = Array.isArray(order.products) && order.products.length
                          ? order.products
                          : [{ title: order.productTitle || 'Product', quantity: 1 }];
                        const lastUpdated = order.status_updated_at || order.created_at || order.createdAt;
                        return (
                          <div key={order.id} className="rounded-xl border border-[#E8EBE8] p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-[#1E231F]">
                                  Order #{order.id?.slice(-6).toUpperCase()}
                                </p>
                                <p className="mt-1 text-sm text-[#4B5A45]">
                                  {items.map((item) => `${item.title || 'Product'} ×${item.quantity || 1}`).join(', ')}
                                </p>
                                <p className="mt-1 text-xs text-[#5C665D]">
                                  Seller: {order.sellerName || 'Seller'} · UGX {Number(order.total || 0).toLocaleString()}
                                </p>
                              </div>
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tracking.statusStyles}`}>
                                {tracking.statusLabel}
                              </span>
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E8EBE8]">
                                <div className="h-full bg-[#2C5530] transition-all" style={{ width: `${tracking.progress}%` }} />
                              </div>
                              <span className="w-10 text-right text-xs text-[#5C665D]">{tracking.progress}%</span>
                            </div>
                            {Array.isArray(order.status_history) && order.status_history.length > 0 && (
                              <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1" aria-label="Order status history">
                                {order.status_history.map((entry, index) => (
                                  <li key={`${entry.status}-${entry.updated_at || index}`} className="text-xs text-[#5C665D]">
                                    <span className="font-semibold capitalize">{String(entry.status || '').replace(/_/g, ' ')}</span>
                                    {entry.updated_at && ` · ${new Date(entry.updated_at).toLocaleDateString()}`}
                                  </li>
                                ))}
                              </ol>
                            )}
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-[#5C665D]">
                                {tracking.note}{lastUpdated ? ` Updated ${new Date(lastUpdated).toLocaleDateString()}.` : ''}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" onClick={() => handleDownloadOrderReceipt(order)}>
                                  <Receipt className="mr-1.5 h-4 w-4" />
                                  Receipt
                                </Button>
                                {!['delivered', 'rejected', 'cancelled'].includes(String(order.status || '').toLowerCase()) && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={remindingOrderId === order.id}
                                    onClick={() => handleRemindSeller(order.id)}
                                  >
                                    <MessageCircle className="mr-1.5 h-4 w-4" />
                                    {remindingOrderId === order.id ? 'Sending...' : 'Remind seller'}
                                  </Button>
                                )}
                                {String(order.status || '').toLowerCase() === 'delivered' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-[#D05A49] text-[#D05A49] hover:bg-[#FDE8E7]"
                                    onClick={() => handleDeleteBuyerOrder(order.id)}
                                  >
                                    <Trash2 className="mr-1.5 h-4 w-4" />
                                    Delete
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Order handling</h2>
                <p className="text-sm text-[#5C665D] max-w-2xl">
                  Review buyer order requests from the shop page and approve or reject them.
                </p>
              </div>
              <Badge className="bg-[#2C5530]/10 text-[#2C5530]">Incoming orders</Badge>
            </div>

            <SellProductsCard
              user={user}
              onProductAdded={(newProduct) => setMyProducts((prev) => [newProduct, ...prev])}
            />

            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Order requests</CardTitle>
                <CardDescription>
                  When a buyer places an order, it appears here for you to approve and contact them.
                </CardDescription>
              </CardHeader>
                <CardContent>
                  {sellerOrders.length === 0 ? (
                    <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-6 text-sm text-[#4B5A45]">
                      No order requests found yet. Buyers can place orders from the shop page, and they will appear here for review.
                    </div>
                  ) : (
                    <div className="admin-table-scroll overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Order #</TableHead>
                            <TableHead>Products</TableHead>
                            <TableHead>Buyer</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-center">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sellerOrders.map((order) => {
                            const orderProducts = [];
                            if (order.products && Array.isArray(order.products) && order.products.length > 0) {
                              order.products.forEach((p) => {
                                const known = getProductById(p.productId || p.id);
                                orderProducts.push({
                                  id: p.productId || p.id,
                                  title: p.title || known?.title || 'Product',
                                  price: p.price || known?.price || 0,
                                  quantity: p.quantity || 1,
                                  image: known?.image_url || known?.image_urls?.[0] || known?.imageUrl || p.image || p.imageUrl || p.imageUrl || null,
                                  description: known?.description || '',
                                  sellerName: known?.sellerName || order.sellerName || 'Member',
                                });
                              });
                            } else if (order.productId || order.productTitle) {
                              const known = getProductById(order.productId);
                              orderProducts.push({
                                id: order.productId,
                                title: order.productTitle || known?.title || 'Product',
                                price: order.productPrice || known?.price || 0,
                                quantity: 1,
                                image: known?.image_url || known?.image_urls?.[0] || known?.imageUrl || order.productImage || order.productImageUrl || null,
                                description: known?.description || '',
                                sellerName: known?.sellerName || order.sellerName || 'Member',
                              });
                            }

                            const orderTotal = Number(order.total || orderProducts.reduce((sum, p) => sum + p.price * p.quantity, 0) || 0);
                            const tracking = describeOrderTracking(order);
                            const requestedDate = new Date(order.created_at || order.createdAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            });

                            return (
                              <TableRow key={order.id}>
                                <TableCell className="font-mono text-xs">
                                  #{order.id?.slice(-6).toUpperCase()}
                                </TableCell>
                                <TableCell>
                                  <div className="space-y-2">
                                    {orderProducts.map((p, idx) => (
                                      <div key={idx} className="flex items-center gap-3">
                                        {p.image ? (
                                          <div className="h-10 w-10 shrink-0 rounded overflow-hidden bg-slate-50">
                                            <img src={getImageUrl(p.image)} alt={p.title} className="h-full w-full object-cover" />
                                          </div>
                                        ) : (
                                          <div className="h-10 w-10 shrink-0 rounded bg-slate-100 flex items-center justify-center">
                                            <ImageIcon className="h-5 w-5 text-slate-400" />
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <p className="text-sm font-semibold text-[#172B12] line-clamp-1 max-w-[180px] overflow-hidden text-ellipsis">{p.title}</p>
                                          <p className="text-xs text-[#4B5A45]">UGX {Number(p.price).toLocaleString()} × {p.quantity}</p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="space-y-1">
                                    <p className="text-sm font-semibold text-[#172B12]">{order.buyerName}</p>
                                    <p className="text-xs text-[#4B5A45]">{order.buyerPhone}</p>
                                    {order.buyerEmail && (
                                      <p className="text-xs text-[#4B5A45]">{order.buyerEmail}</p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-right font-bold text-[#1E231F]">
                                  UGX {orderTotal.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-sm text-[#4B5A45]">
                                  {requestedDate}
                                </TableCell>
                                <TableCell>
                                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tracking.statusStyles}`}>
                                    {tracking.statusLabel}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <div className="flex justify-center gap-2">
                                    {order.status === 'pending' && (
                                      <>
                                        <Button size="sm" className="bg-[#2C5530] text-white hover:bg-[#1A3B20]" onClick={() => handleOrderStatusChange(order.id, 'approved')}>
                                          Approve
                                        </Button>
                                        <Button size="sm" variant="outline" className="border-[#D05A49] text-[#D05A49] hover:bg-[#FDE8E7]" onClick={() => handleOrderStatusChange(order.id, 'rejected')}>
                                          Decline
                                        </Button>
                                      </>
                                    )}
                                    {order.status === 'approved' && (
                                      <Button size="sm" variant="outline" onClick={() => handleOrderStatusChange(order.id, 'processing')}>
                                        Start preparing
                                      </Button>
                                    )}
                                    {order.status === 'processing' && (
                                      <Button size="sm" variant="outline" onClick={() => handleOrderStatusChange(order.id, 'shipped')}>
                                        Mark shipped
                                      </Button>
                                    )}
                                    {(order.status === 'shipped' || order.shipped) && !order.delivered && (
                                      <Button size="sm" variant="outline" onClick={() => handleOrderStatusChange(order.id, 'delivered')}>
                                        Mark delivered
                                      </Button>
                                    )}
                                    <Button size="sm" variant="outline" className="border-[#2C5530] text-[#2C5530] hover:bg-[#2C5530]/5" onClick={() => handleNotifyBuyer(order)}>
                                      Notify Buyer
                                    </Button>
                                    <Button size="sm" variant="outline" className="border-[#9B9B9B] text-[#5C665D] hover:bg-[#F1F1F1]" onClick={() => handleDeleteOrder(order.id)}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
            </Card>

            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Your listed products</CardTitle>
                <CardDescription>
                  These are the items buyers can order from you on the shop page.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!Array.isArray(myProducts) || myProducts.length === 0 ? (
                  <div className="rounded-xl border border-[#E8EBE8] bg-[#F7FCF4] p-6 text-sm text-[#4B5A45]">
                    No products found. Your current shop listings will appear here when available.
                  </div>
                ) : (
                  <div className="admin-table-scroll overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Uploaded</TableHead>
                          <TableHead className="text-center">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {myProducts.map((product) => (
                          <TableRow key={product.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                {product.image_url ? (
                                  <div className="h-12 w-12 shrink-0 rounded overflow-hidden bg-slate-50">
                                    <img src={getImageUrl(product.image_url)} alt={product.title} className="h-full w-full object-cover" />
                                  </div>
                                ) : (
                                  <div className="h-12 w-12 shrink-0 rounded bg-slate-100 flex items-center justify-center">
                                    <ImageIcon className="h-6 w-6 text-slate-400" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#172B12] line-clamp-1 max-w-[180px] overflow-hidden text-ellipsis">{product.title}</p>
                                  <div className="hidden sm:block">
                                    {expandedProducts.has(product.id) ? (
                                      <>
                                        <p className="text-xs text-[#4B5A45] mt-1">{product.description || 'No description provided'}</p>
                                        <button
                                          className="text-xs text-[#2C5530] hover:text-[#1A3B20] underline mt-1"
                                          onClick={() => handleToggleProductDescription(product.id)}
                                        >
                                          Hide
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        className="text-xs text-[#2C5530] hover:text-[#1A3B20] underline mt-1"
                                        onClick={() => handleToggleProductDescription(product.id)}
                                      >
                                        {product.description ? 'Show description' : 'No description provided'}
                                      </button>
                                    )}
                                  </div>
                                  <div className="sm:hidden">
                                    {product.description && (
                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <p className="text-xs text-[#4B5A45] mt-1 line-clamp-2 cursor-help">{product.description}</p>
                                          </TooltipTrigger>
                                          <TooltipContent className="max-w-[240px] p-3 text-sm text-[#1E231F] bg-[#F7FCF4] border border-[#E8EBE8]">
                                            {product.description}
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm text-[#5C665D]">{PRODUCT_CATEGORIES.find((cat) => cat.value === product.category)?.label || product.category}</p>
                            </TableCell>
                            <TableCell className="text-right font-bold text-[#1E231F]">
                              {product.price !== null && product.price !== undefined && Number(product.price) > 0 ? (
                                `UGX ${Number(product.price).toLocaleString()}`
                              ) : product.contact_phone ? (
                                <span className="text-[#D48C70]">Contact: {product.contact_phone}</span>
                              ) : (
                                <span className="text-slate-400">Contact seller</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {product.sold_out ? (
                                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-[#FBD7D4] text-[#D05A49]">
                                  Sold Out
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-[#DEF2DD] text-[#2C5530]">
                                  Available
                                </span>
                              )}
                            </TableCell>
<TableCell>
                               <p className="text-sm text-[#4B5A45]">{new Date(product.created_at || product.createdAt).toLocaleDateString()}</p>
                             </TableCell>
                             <TableCell>
                               {renderProductStatusBadge(product)}
                             </TableCell>
<TableCell>
                               <div className="flex justify-center gap-2">
                                 <Button
                                   size="sm"
                                   variant="outline"
                                   className={product.sold_out
                                     ? 'border-[#2C5530] text-[#2C5530] hover:bg-[#2C5530]/5'
                                     : 'border-[#C57A17] text-[#C57A17] hover:bg-[#FEF6E8]'}
                                   onClick={() => handleToggleSoldOut(product)}
                                 >
                                   {product.sold_out ? 'Mark Available' : 'Mark Sold Out'}
                                 </Button>
                                 {product._status === 'pending' && (
                                   <Button
                                     size="sm"
                                     variant="outline"
                                     className="border-[#E8B25C] text-[#C57A17] hover:bg-[#FEF6E8]"
                                     onClick={() => handleCancelProduct(product)}
                                   >
                                     Cancel
                                   </Button>
                                 )}
                                 <Button
                                   size="sm"
                                   variant="outline"
                                   className="border-[#D05A49] text-[#D05A49] hover:bg-[#FDE8E7]"
                                   onClick={() => handleDeleteProduct(product.id)}
                                 >
                                   Delete
                                 </Button>
                               </div>
                             </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Financials Tab */}
        {activeTab === 'financials' && (
          <div className="space-y-6 animate-fade-in" data-testid="financials-tab">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Group Financials</h2>
              <div className="flex items-center gap-2 flex-wrap">
                {isAdmin && activeFinancialTab === 'overview' && (
                  <Button
                    variant="outline"
                    onClick={() => exportFullGroupReportPDF({ financials, deposits, loans, withdrawals, pettyCash: financials?.petty_cash_items || [], members }).catch(() => {})}
                    data-testid="export-full-report-pdf"
                    className="border-[#2C5530] text-[#2C5530] rounded-full"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Full Group Report
                  </Button>
                )}
                {activeFinancialTab === 'overview' && (financials?.petty_cash_items?.length > 0) && (
                  <Button
                    variant="outline"
                    onClick={() => exportPettyCashPDF(financials.petty_cash_items).catch(() => {})}
                    data-testid="export-petty-cash-pdf"
                    className="border-[#E8EBE8] rounded-full"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Export Petty Cash
                  </Button>
                )}
              </div>
            </div>

            <div className="admin-table-scroll overflow-x-auto">
              <div className="flex items-center gap-1 bg-[#F5F7F5] p-1 rounded-xl w-fit min-w-max">
                <button 
                  onClick={() => setActiveFinancialTab('overview')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'overview' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Financials
                </button>
                <button 
                  onClick={() => setActiveFinancialTab('deposits')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'deposits' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Deposits
                </button>
                <button 
                  onClick={() => setActiveFinancialTab('loans')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'loans' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Loans
                </button>
                <button 
                  onClick={() => setActiveFinancialTab('quick_loan')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'quick_loan' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Quick Loan
                </button>
                <button 
                  onClick={() => setActiveFinancialTab('withdrawals')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'withdrawals' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Withdrawals
                </button>
                <button 
                  onClick={() => setActiveFinancialTab('petty-cash')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeFinancialTab === 'petty-cash' ? 'bg-[#2C5530] text-white shadow-sm' : 'text-[#5C665D] hover:text-[#1E231F]'}`}
                >
                  Petty Cash
                </button>
              </div>
            </div>

            {activeFinancialTab === 'overview' && (
            <div className="space-y-6">
            {/* Total Group Balance Card */}
            <Card className="bg-[#2C5530] border-none shadow-lg">
              <CardContent className="p-6">
                <div className="min-w-0 text-center">
                  <p className="text-white/70 text-sm font-medium uppercase tracking-wide">Total Group Balance</p>
                  <div className="mt-2 flex min-w-0 flex-wrap items-center justify-center gap-2">
                    <p className="min-w-0 break-words text-2xl font-extrabold text-white font-numbers sm:text-5xl">
                      {accountBalanceVisible ? formatCurrency(financials?.total_group_balance) : '*****'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAccountBalanceVisible((visible) => !visible)}
                      aria-label={accountBalanceVisible ? 'Hide account balance' : 'Show account balance'}
                      aria-pressed={accountBalanceVisible}
                      className="shrink-0 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {accountBalanceVisible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-white/70 text-sm mt-2">
                    Member savings and development funds, less petty cash
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Financial Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#347242]/10 rounded-full flex items-center justify-center">
                      <PiggyBank className="w-5 h-5 text-[#347242]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Member Savings</p>
                      <p className="text-lg font-bold text-[#347242] font-numbers">
                        {accountBalanceVisible ? formatCurrency(financials?.total_savings) : '*****'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#347242]/10 rounded-full flex items-center justify-center">
                      <PiggyBank className="w-5 h-5 text-[#347242]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Net Member Savings</p>
                      <p className="text-lg font-bold text-[#347242] font-numbers">
                        {accountBalanceVisible
                          ? formatCurrency(Math.max(0, (financials?.total_savings || 0) - (financials?.active_loans_amount || 0)))
                          : '*****'}
                      </p>
                      <p className="text-xs text-[#5C665D]">Member savings after active loans</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#2C5530]/10 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-[#2C5530]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Development Fund</p>
                      <p className="text-lg font-bold text-[#2C5530] font-numbers">
                        {accountBalanceVisible ? formatCurrency(financials?.total_development_fund) : '*****'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#D48C70]/10 rounded-full flex items-center justify-center">
                      <Percent className="w-5 h-5 text-[#D48C70]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Loan Interest Received</p>
                      <p className="text-lg font-bold text-[#D48C70] font-numbers">
                        {accountBalanceVisible ? formatCurrency(financials?.total_interest_earned) : '*****'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#E8B25C]/10 rounded-full flex items-center justify-center">
                      <Clock className="w-5 h-5 text-[#E8B25C]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Late Fees</p>
                      <p className="text-lg font-bold text-[#E8B25C] font-numbers">
                        {accountBalanceVisible ? formatCurrency(financials?.total_late_fees) : '*****'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#D05A49]/10 rounded-full flex items-center justify-center">
                      <Receipt className="w-5 h-5 text-[#D05A49]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#5C665D]">Petty Cash Used</p>
                      <p className="text-lg font-bold text-[#D05A49] font-numbers">
                        -{formatCurrency(financials?.total_petty_cash_used)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Loans Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-[#5C665D]">Active Loans</p>
                      <p className="text-2xl font-bold text-[#D48C70] font-numbers">
                        {formatCurrency(financials?.active_loans_amount)}
                      </p>
                      <p className="text-xs text-[#5C665D]">{financials?.active_loans_count || 0} loans</p>
                      <p className="text-xs text-[#5C665D] mt-1">Deducted from Member Savings only</p>
                    </div>
                    <CreditCard className="w-10 h-10 text-[#D48C70]/30" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-[#5C665D]">Repaid Loans</p>
                      <p className="text-2xl font-bold text-[#347242] font-numbers">
                        {formatCurrency(financials?.repaid_loans_amount)}
                      </p>
                      <p className="text-xs text-[#5C665D]">{financials?.repaid_loans_count || 0} loans</p>
                    </div>
                    <CheckCircle className="w-10 h-10 text-[#347242]/30" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-[#5C665D]">Total Withdrawals</p>
                      <p className="text-2xl font-bold text-[#5C665D] font-numbers">
                        {formatCurrency(financials?.total_withdrawals)}
                      </p>
                      <p className="text-xs text-[#5C665D]">Approved</p>
                    </div>
                    <ArrowDownRight className="w-10 h-10 text-[#5C665D]/30" />
                  </div>
                </CardContent>
              </Card>
            </div>
            </div>
            )}

            {activeFinancialTab === 'deposits' && (
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
<CardTitle className="font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                     <ArrowUpRight className="w-5 h-5 text-[#347242]" />
                     Deposits
                   </CardTitle>
                   <div className="flex items-center gap-2">
                     {selectedFinancialDeposits.size > 0 && (
                       <Button
                         variant="outline"
                         className="border-[#D05A49] text-[#D05A49] rounded-full text-xs"
                         onClick={handleDeleteSelectedFinancialDeposits}
                       >
                         <Trash2 className="w-4 h-4 mr-1" />
                         Delete Selected ({selectedFinancialDeposits.size})
</Button>
                      )}
                   </div>
                   <Select value={depositMonthFilter} onValueChange={setDepositMonthFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All months" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All months</SelectItem>
                      {[...new Set(deposits.map(d => d.month).filter(Boolean))].sort().reverse().map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
                    <thead>
<tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D] whitespace-nowrap w-10">
                           <Checkbox
                             checked={deposits.some((d) => !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved'))
                               && deposits.filter((d) => !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved'))
                                 .every((d) => selectedFinancialDeposits.has(d.id))}
                             onCheckedChange={(checked) => handleSelectAllFinancialDeposits(checked)}
                           />
                         </th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Member</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Type</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Late Fee</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                       </tr>
                     </thead>
                     <tbody>
                       {deposits.filter(d => depositMonthFilter === 'all' || d.month === depositMonthFilter).map((d) => {
                         const canDelete = !(d.deposit_type === 'quick_loan_payment' && d.status === 'approved')
                           && (d.user_id === user?.id || isTreasurer);
                         return (
                           <tr key={d.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                             <td className="py-4 px-6 text-[#1E231F] whitespace-nowrap">
                               <Checkbox
                                 checked={selectedFinancialDeposits.has(d.id)}
                                 onCheckedChange={(checked) => handleToggleFinancialDeposit(d.id)}
                                 disabled={d.deposit_type === 'quick_loan_payment' && d.status === 'approved'}
                               />
                             </td>
                             <td className="py-4 px-6 text-[#1E231F]">
                               {new Date(d.created_at).toLocaleDateString()}
                             </td>
                             <td className="py-4 px-6 text-[#1E231F]">
                               {d.user_name || '-'}
                             </td>
                             <td className="py-4 px-6 text-[#1E231F]">
                               {d.deposit_type === 'quick_loan_payment'
                                 ? 'Quick Loan Repayment'
                                 : d.deposit_type === 'development_fee'
                                   ? 'Development'
                                   : d.deposit_type === 'loan_payment'
                                     ? 'Loan Payment'
                                     : 'Savings'}
                             </td>
                             <td className="py-4 px-6 font-semibold text-[#347242] font-numbers">
                               {formatCurrency(d.amount)}
                             </td>
                             <td className="py-4 px-6 text-[#D05A49] font-numbers">
                               {d.late_fee > 0 ? formatCurrency(d.late_fee) : '-'}
                             </td>
                             <td className="py-4 px-6">{getStatusBadge(d.status)}</td>
                             <td className="py-4 px-6">
                               {canDelete ? (
                                 <button
                                   type="button"
                                   onClick={() => handleDeleteRecord('deposits', d.id)}
                                   title="Delete deposit"
                                   className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               ) : (
                                 <span className="text-[#5C665D] text-xs">-</span>
                               )}
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                   {deposits.length === 0 && (
                     <p className="text-center text-[#5C665D] py-8">No deposits yet</p>
                   )}
                </div>
              </CardContent>
            </Card>
            )}

            {activeFinancialTab === 'loans' && (
            <div className="space-y-6">
            {/* Loans Awaiting Your Guarantor Approval */}
            {pendingGuarantorLoans.length > 0 && (
              <Card className="bg-[#D48C70]/10 border border-[#D48C70]/30" data-testid="guarantor-pending-section">
                <CardHeader>
                  <CardTitle className="text-[#1E231F] flex items-center gap-2 text-lg">
                    <UserCheck className="w-5 h-5 text-[#D48C70]" />
                    Awaiting Your Guarantor Approval
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingGuarantorLoans.map((l) => (
                    <div key={l.id} className="bg-white p-4 rounded-xl border border-[#E8EBE8]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#1E231F]">{l.user_name}</p>
                          <p className="text-sm text-[#5C665D]">
                            Amount: <span className="font-bold text-[#D48C70]">{formatCurrency(l.amount)}</span>
                            {' • '}
                            Total Due: <span className="font-bold">{formatCurrency(l.total_due || l.outstanding_balance || l.initial_total_due || l.amount * 1.03)}</span>
                          </p>
                          {l.reason && <p className="text-xs text-[#5C665D] mt-1 italic">"{l.reason}"</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleGuarantorApproval(l.id, true)}
                            data-testid={`guarantor-approve-${l.id}`}
                            className="bg-[#347242] hover:bg-[#2C5530] rounded-full"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleGuarantorApproval(l.id, false)}
                            data-testid={`guarantor-reject-${l.id}`}
                            variant="outline"
                            className="border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 rounded-full"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#D48C70]" />
                    Loans
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {selectedFinancialLoans.size > 0 && (
                      <Button
                        variant="outline"
                        className="border-[#D05A49] text-[#D05A49] rounded-full text-xs"
                        onClick={handleDeleteSelectedFinancialLoans}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete Selected ({selectedFinancialLoans.size})
                      </Button>
                    )}
                  </div>
                  <Select value={loanMonthFilter} onValueChange={setLoanMonthFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All months" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All months</SelectItem>
                      {[...new Set(loans.map(l => l.created_at ? new Date(l.created_at).toISOString().slice(0, 7) : '').filter(Boolean))].sort().reverse().map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
                      <thead>
                        <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D] whitespace-nowrap w-10">
                            <Checkbox
                              checked={loans.length > 0 && loans.every((l) => selectedFinancialLoans.has(l.id))}
                              onCheckedChange={(checked) => handleSelectAllFinancialLoans(checked)}
                            />
                          </th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Member</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Guarantor</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Interest</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Total Due</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                        </tr>
                      </thead>
                     <tbody>
                       {loans.filter(l => loanMonthFilter === 'all' || (l.created_at ? new Date(l.created_at).toISOString().slice(0, 7) === loanMonthFilter : false)).slice(0, 20).map((l) => {
                         const canDelete = l.user_id === user?.id || isTreasurer;
                         const outstanding = l.outstanding_balance ?? l.total_due ?? l.initial_total_due ?? l.amount * 1.03;
                         return (
                            <tr key={l.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                              <td className="py-4 px-6 text-[#1E231F] whitespace-nowrap">
                                <Checkbox
                                  checked={selectedFinancialLoans.has(l.id)}
                                  onCheckedChange={(checked) => handleToggleFinancialLoan(l.id)}
                                />
                              </td>
                              <td className="py-4 px-6 text-[#1E231F]">
                                {new Date(l.created_at).toLocaleDateString()}
                              </td>
                              <td className="py-4 px-6 text-[#1E231F]">
                                {l.user_name || '-'}
                              </td>
                              <td className="py-4 px-6 font-semibold text-[#D48C70] font-numbers">
                                {formatCurrency(l.amount)}
                              </td>
                              <td className="py-4 px-6 text-[#1E231F]">
                                <div className="flex items-center gap-1">
                                  <UserCheck className="w-4 h-4 text-[#5C665D]" />
                                  {l.guarantor_name || '-'}
                                </div>
                              </td>
                              <td className="py-4 px-6 text-[#5C665D] font-numbers">
                                {l.current_interest ? formatCurrency(l.current_interest) : '-'}
                              </td>
                              <td className="py-4 px-6 font-semibold text-[#1E231F] font-numbers">
                                {formatCurrency(outstanding)}
                              </td>
                              <td className="py-4 px-6">{getStatusBadge(l.status)}</td>
                              <td className="py-4 px-6">
                                {canDelete ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRecord('loans', l.id)}
                                    title="Delete"
                                    className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="text-[#5C665D] text-xs">-</span>
                                )}
                              </td>
                            </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {loans.length === 0 && (
                    <p className="text-center text-[#5C665D] py-8">No loans yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
            </div>
            )}
            
            {activeFinancialTab === 'quick_loan' && (
            <div className="space-y-6">
              {myQuickLoans.length === 0 ? (
                <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                  <CardContent className="p-8 text-center">
                    <CreditCard className="w-12 h-12 text-[#5C665D] mx-auto mb-3" />
                    <p className="text-[#5C665D]">No quick loans associated with your code</p>
                  </CardContent>
                </Card>
              ) : (
                myQuickLoans.map((l) => {
                  const outstanding = l.outstanding_balance ?? l.total_due ?? l.amount;
                  return (
                    <Card key={l.id} className="bg-[#D48C70]/10 border border-[#D48C70]/30">
                      <CardHeader>
                        <CardTitle className="text-[#1E231F] flex items-center gap-2 text-lg">
                          <CreditCard className="w-5 h-5 text-[#D48C70]" />
                          {l.loan_name || 'Quick Loan'}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="bg-white p-4 rounded-xl border border-[#E8EBE8]">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="font-semibold text-[#1E231F]">{l.loan_name}</p>
                              <p className="text-sm text-[#5C665D]">
                                Amount: <span className="font-bold text-[#D48C70]">{formatCurrency(l.amount)}</span>
                                {' • '}
                                Interest: <span className="font-bold">{formatCurrency(l.current_interest || 0)}</span>
                                {' • '}
                                Outstanding: <span className="font-bold">{formatCurrency(outstanding)}</span>
                              </p>
                              <p className="text-xs text-[#5C665D]">
                                Status: {l.status === 'approved' ? 'Approved' : l.status === 'pending_treasurer' ? 'Pending Treasurer' : l.status}
                              </p>
                            </div>
                            {l.pending_repayment_amount > 0 && (
                              <p className="text-xs text-amber-700">Repayment pending administrator approval: {formatCurrency(l.pending_repayment_amount)}</p>
                            )}
                            {l.status === 'approved' && !l.repaid && !isAdmin && !isTreasurer && !l.pending_repayment_amount && (
                              <Button
                                size="sm"
                                onClick={() => handleRepayQuickLoan(l.id, outstanding)}
                                className="bg-[#347242] hover:bg-[#2C5530] rounded-full"
                              >
                                Repay
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
            )}

            {activeFinancialTab === 'withdrawals' && (
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <ArrowDownRight className="w-5 h-5 text-[#D05A49]" />
                    Withdrawals
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {selectedFinancialWithdrawals.size > 0 && (
                      <Button
                        variant="outline"
                        className="border-[#D05A49] text-[#D05A49] rounded-full text-xs"
                        onClick={handleDeleteSelectedFinancialWithdrawals}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete Selected ({selectedFinancialWithdrawals.size})
                      </Button>
                    )}
                  </div>
                  <Select value={withdrawalMonthFilter} onValueChange={setWithdrawalMonthFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All months" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All months</SelectItem>
                      {[...new Set(withdrawals.map(w => w.created_at ? new Date(w.created_at).toISOString().slice(0, 7) : '').filter(Boolean))].sort().reverse().map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
<thead>
                       <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D] whitespace-nowrap w-10">
                           <Checkbox
                             checked={withdrawals.length > 0 && withdrawals.every((w) => selectedFinancialWithdrawals.has(w.id))}
                             onCheckedChange={(checked) => handleSelectAllFinancialWithdrawals(checked)}
                           />
                         </th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Type</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Reason</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Status</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>
                       </tr>
                     </thead>
                     <tbody>
                       {withdrawals.filter(w => withdrawalMonthFilter === 'all' || (w.created_at ? new Date(w.created_at).toISOString().slice(0, 7) === withdrawalMonthFilter : false)).slice(0, 20).map((w) => {
                         const canDelete = w.user_id === user?.id || isTreasurer;
                         return (
                           <tr key={w.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                             <td className="py-4 px-6 text-[#1E231F] whitespace-nowrap">
                               <Checkbox
                                 checked={selectedFinancialWithdrawals.has(w.id)}
                                 onCheckedChange={(checked) => handleToggleFinancialWithdrawal(w.id)}
                               />
                             </td>
                             <td className="py-4 px-6 text-[#1E231F]">
                               {new Date(w.created_at).toLocaleDateString()}
                             </td>
                             <td className="py-4 px-6 font-semibold text-[#D05A49] font-numbers">
                               {formatCurrency(w.amount)}
                             </td>
                             <td className="py-4 px-6 text-[#1E231F]">
                               {w.withdrawal_type === 'leaving_group' ? 'Leaving Group' : 'Regular'}
                             </td>
                             <td className="py-4 px-6 text-[#5C665D]">{w.reason || '-'}</td>
                             <td className="py-4 px-6">
                               {getStatusBadge(w.status)}
                               {getWithdrawalNoticeText(w) && (
                                 <p className="mt-1 text-xs text-[#5C665D]">{getWithdrawalNoticeText(w)}</p>
                               )}
                             </td>
                             <td className="py-4 px-6">
                               {w.status === 'waiting_period' && w.user_id === user?.id ? (
                                 <Button
                                   type="button"
                                   size="sm"
                                   variant="outline"
                                   onClick={() => handleCancelWithdrawalNotice(w.id)}
                                   className="border-[#D05A49]/50 text-[#A34E36] hover:bg-[#D05A49]/10"
                                 >
                                   Cancel
                                 </Button>
                               ) : canDelete ? (
                                 <button
                                   type="button"
                                   onClick={() => handleDeleteRecord('withdrawals', w.id)}
                                   title="Delete withdrawal"
                                   className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               ) : (
                                 <span className="text-[#5C665D] text-xs">-</span>
                               )}
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                   {withdrawals.length === 0 && (
                     <p className="text-center text-[#5C665D] py-8">No withdrawals yet</p>
                   )}
                </div>
              </CardContent>
            </Card>
            )}

            {activeFinancialTab === 'petty-cash' && (
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
<div className="flex items-center gap-3">
                   <CardTitle className="font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                     <Receipt className="w-5 h-5 text-[#D48C70]" />
                     Petty Cash Expenses
                   </CardTitle>
                    <div className="flex items-center gap-2">
                      {selectedFinancialPettyCash.size > 0 && (
                        <Button
                          variant="outline"
                          className="border-[#D05A49] text-[#D05A49] rounded-full text-xs"
                          onClick={handleDeleteSelectedFinancialPettyCash}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete Selected ({selectedFinancialPettyCash.size})
                        </Button>
                      )}
                    </div>
                   <Select value={pettyCashMonthFilter} onValueChange={setPettyCashMonthFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All months" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All months</SelectItem>
                      {[...new Set((financials?.petty_cash_items || []).map(pc => pc.created_at ? new Date(pc.created_at).toISOString().slice(0, 7) : '').filter(Boolean))].sort().reverse().map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isAdmin && (
                  <Dialog open={pettyCashDialogOpen} onOpenChange={setPettyCashDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-[#D48C70] hover:bg-[#BD7B60] rounded-full">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Petty Cash
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle className="text-[#1E231F]">Add Petty Cash Expense</DialogTitle>
                        <DialogDescription className="text-[#5C665D]">
                          Record group expenses (stationary, transport, etc.)
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleAddPettyCash} className="space-y-4 mt-4">
                        <div className="space-y-2">
                          <Label className="text-[#1E231F]">Amount (UGX)</Label>
                          <Input
                            type="number"
                            value={pettyCashAmount}
                            onChange={(e) => setPettyCashAmount(e.target.value)}
                            placeholder="5000"
                            required
                            min="1"
                            className="bg-white border-[#E8EBE8] text-[#1E231F]"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[#1E231F]">Category</Label>
                          <Select value={pettyCashCategory} onValueChange={setPettyCashCategory}>
                            <SelectTrigger className="bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="general">General</SelectItem>
                              <SelectItem value="transport">Transport</SelectItem>
                              <SelectItem value="stationary">Stationary</SelectItem>
                              <SelectItem value="refreshments">Refreshments</SelectItem>
                              <SelectItem value="communication">Communication</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[#1E231F]">Description</Label>
                          <Textarea
                            value={pettyCashDescription}
                            onChange={(e) => setPettyCashDescription(e.target.value)}
                            placeholder="What was the expense for?"
                            required
                            className="bg-white border-[#E8EBE8] text-[#1E231F]"
                          />
                        </div>
                        <Button type="submit" className="w-full bg-[#D48C70] hover:bg-[#BD7B60] rounded-full">
                          Add Expense
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <div className="admin-table-scroll overflow-x-auto">
                  <table className="w-full">
<thead>
                       <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D] whitespace-nowrap w-10">
                           <Checkbox
                             checked={(financials?.petty_cash_items || []).length > 0 && (financials?.petty_cash_items || []).every((pc) => selectedFinancialPettyCash.has(pc.id))}
                             onCheckedChange={(checked) => handleSelectAllFinancialPettyCash(checked)}
                           />
                         </th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Date</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Amount</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Category</th>
                         <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Description</th>
                         {isAdmin && <th className="text-left py-4 px-6 text-sm font-semibold text-[#5C665D]">Action</th>}
                       </tr>
                     </thead>
                     <tbody>
                       {(financials?.petty_cash_items || []).filter(pc => pettyCashMonthFilter === 'all' || (pc.created_at ? new Date(pc.created_at).toISOString().slice(0, 7) === pettyCashMonthFilter : false)).map((pc) => (
                         <tr key={pc.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5] transition-colors">
                           <td className="py-4 px-6 text-[#1E231F] whitespace-nowrap">
                             <Checkbox
                               checked={selectedFinancialPettyCash.has(pc.id)}
                               onCheckedChange={(checked) => handleToggleFinancialPettyCash(pc.id)}
                             />
                           </td>
                           <td className="py-4 px-6 text-[#1E231F]">
                             {new Date(pc.created_at).toLocaleDateString()}
                           </td>
                           <td className="py-4 px-6 font-semibold text-[#D48C70] font-numbers">
                             {formatCurrency(pc.amount)}
                           </td>
                           <td className="py-4 px-6 text-[#1E231F]">
                             {pc.category ? pc.category.charAt(0).toUpperCase() + pc.category.slice(1) : '-'}
                           </td>
                           <td className="py-4 px-6 text-[#5C665D]">{pc.description || '-'}</td>
                           {isAdmin && (
                             <td className="py-4 px-6">
                               <button
                                 onClick={() => handleDeleteRecord('petty-cash', pc.id)}
                                 data-testid={`delete-petty-cash-${pc.id}`}
                                title="Delete petty cash entry"
                                className="p-1.5 rounded-full text-[#D05A49] hover:bg-[#D05A49]/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(!financials?.petty_cash_items || financials.petty_cash_items.length === 0) && (
                    <p className="text-center text-[#5C665D] py-8">No petty cash expenses yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
            )}
          </div>
        )}

        {/* Rules Tab */}

        {/* Rules Tab */}
        {activeTab === 'rules' && (
          <div className="space-y-6 animate-fade-in" data-testid="rules-tab">
            <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Group Rules</h2>
            
            <Card className="bg-white border border-[#E8EBE8] shadow-sm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  {rules?.rules?.map((rule, index) => (
                    <div key={index} className="flex items-start gap-3 pb-4 border-b border-[#E8EBE8] last:border-0 last:pb-0">
                      <div className="w-8 h-8 bg-[#2C5530]/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-[#2C5530]">{index + 1}</span>
                      </div>
                      <p className="text-[#1E231F]">{rule}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-[#2C5530]/5 border border-[#2C5530]/20">
                <CardContent className="p-4 text-center">
                  <Calendar className="w-8 h-8 text-[#2C5530] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Year End Date</p>
                  <p className="font-bold text-[#1E231F]">{rules?.year_end_date}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#D48C70]/5 border border-[#D48C70]/20">
                <CardContent className="p-4 text-center">
                  <CreditCard className="w-8 h-8 text-[#D48C70] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Max Loan</p>
                  <p className="font-bold text-[#1E231F]">{formatCurrency(userMaxLoan)}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#347242]/5 border border-[#347242]/20">
                <CardContent className="p-4 text-center">
                  <PiggyBank className="w-8 h-8 text-[#347242] mx-auto mb-2" />
                  <p className="text-sm text-[#5C665D]">Monthly Deposit</p>
                  <p className="font-bold text-[#1E231F]">{formatCurrency(rules?.monthly_savings)}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

{/* Admin Tab */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-8 animate-fade-in" data-testid="admin-tab">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E8EBE8] bg-white p-2 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveAdminPage('admin-panel')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'admin-panel' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
              >
                Admin Panel
              </button>
              <button
                type="button"
                onClick={() => setActiveAdminPage('active-loans')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'active-loans' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
              >
                Active Loans (Record Payments)
              </button>
              <button
                type="button"
                onClick={() => setActiveAdminPage('member-verification')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'member-verification' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
              >
                Member Verification
              </button>
              <button
                type="button"
                onClick={() => setActiveAdminPage('member-management')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'member-management' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
              >
                Member Management (Treasurer)
              </button>
              {isTreasurer && (
                <button
                  type="button"
                  onClick={() => setActiveAdminPage('member-financial-period')}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'member-financial-period' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
                  data-testid="member-financial-period-settings-tab"
                >
                  Savings & Loan Dates
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveAdminPage('broadcast')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${activeAdminPage === 'broadcast' ? 'bg-[#2C5530] text-white' : 'text-[#5C665D] hover:bg-[#ECF8E9] hover:text-[#2C5530]'}`}
              >
                Treasury Broadcast
              </button>
            </div>

            <h2 className="text-2xl font-bold font-['Manrope'] text-[#1E231F]">Admin Panel</h2>

            {isTreasurer && activeAdminPage === 'member-financial-period' && (
              <Card className="max-w-2xl border border-[#E8EBE8] bg-white shadow-sm" data-testid="member-financial-period-settings">
                <CardHeader>
                  <CardTitle className="text-[#1E231F]">Savings and loan request period</CardTitle>
                  <CardDescription className="text-[#5C665D]">
                    Member savings deposits and loan requests are accepted only from the start date through the end date, inclusive. Missed-payment auto-loans are also paused outside this period.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {rules?.member_financial_period_message && (
                    <p className={`mb-4 text-sm font-medium ${rules.member_financial_period_open ? 'text-[#2C5530]' : 'text-[#A34E36]'}`}>
                      {rules.member_financial_period_message}
                    </p>
                  )}
                  <form onSubmit={handleSaveMemberFinancialPeriod} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="member-period-start">Start date</Label>
                      <Input
                        id="member-period-start"
                        type="date"
                        value={memberPeriodStartDate}
                        onChange={(event) => setMemberPeriodStartDate(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="member-period-end">End date</Label>
                      <Input
                        id="member-period-end"
                        type="date"
                        value={memberPeriodEndDate}
                        onChange={(event) => setMemberPeriodEndDate(event.target.value)}
                        min={memberPeriodStartDate || undefined}
                        required
                      />
                    </div>
                    <Button type="submit" className="bg-[#2C5530] hover:bg-[#214024]" disabled={memberFinancialPeriodSaving}>
                      {memberFinancialPeriodSaving ? 'Saving dates...' : 'Save dates'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {isAdmin && activeAdminPage === 'member-verification' && (
              <div>
                <p className="mb-3 text-sm text-[#5C665D]">
                  Only verified members' codes can be used to register premium members.
                </p>
                <div className="admin-table-scroll w-full overflow-x-auto rounded-xl border border-[#E8EBE8] bg-white shadow-sm">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-[#5C665D]">Member</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-[#5C665D]">Patron</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-[#5C665D]">Member Code</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-[#5C665D]">Status</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-[#5C665D]">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => {
                      const verified = member.is_verified === true;
                      return (
                        <tr key={member.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5]">
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#1E231F]">
                              <VerifiedMemberName name={member.name} verified={member.is_verified} />
                            </p>
                            <p className="text-xs text-[#5C665D]">{member.phone || member.email}</p>
                          </td>
                          <td className="px-4 py-3 text-sm text-[#5C665D]">{member.patron?.name || '-'}</td>
                          <td className="px-4 py-3 text-sm text-[#5C665D]">
                            {member.member_code ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{member.member_code}</span>
                                {isAdmin && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handlePromptMemberCode(member.id)}
                                  >
                                    Change code
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <span>Not assigned</span>
                                {isAdmin && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleAssignMemberCode(member.id)}
                                    >
                                      Generate code
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handlePromptMemberCode(member.id)}
                                    >
                                      Enter code
                                    </Button>
                                  </>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${verified ? 'bg-[#DEF2DD] text-[#2C5530]' : 'bg-[#FEF6E8] text-[#C57A17]'}`}>
                              {verified ? 'Verified' : 'Not verified'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant={verified ? 'outline' : 'default'}
                              onClick={() => handleSetMemberVerification(member.id, !verified)}
                              className={verified ? 'border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10' : 'bg-[#347242] hover:bg-[#2C5530]'}
                            >
                              {verified ? 'Remove verification' : 'Verify member'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                    {members.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-sm text-[#5C665D]">No members found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                </div>
              </div>
            )}

            {isAdmin && activeAdminPage === 'broadcast' && (
              <div className="rounded-2xl border border-[#E8EBE8] bg-white p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-lg font-semibold text-[#1E231F]">Treasury Broadcast</h3>
                  <p className="text-sm text-[#5C665D]">Write a message that will appear for members when they log in.</p>
                </div>
                <div className="space-y-3">
                  <Textarea
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="Example: New product launch this Friday..."
                    rows={4}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => setAnnouncementText('')}
                    >
                      Clear
                    </Button>
                    <Button
                      type="button"
                      className="bg-[#2C5530] hover:bg-[#214024] rounded-full"
                      onClick={handleSaveAnnouncement}
                    >
                      Save announcement
                    </Button>
                  </div>
                </div>

                {isTreasurer && (
                  <div className="mt-6 flex flex-col gap-4 border-t border-[#E8EBE8] pt-4">
                    <div>
                      <h4 className="text-sm font-semibold text-[#1E231F]">Shop hero poster</h4>
                      <p className="text-sm text-[#5C665D]">Upload hero images with an optional label, headline, and supporting text for each. The shop cycles through them every 5 seconds.</p>
                    </div>
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        {shopHeroPosters.map((poster) => (
                          <div key={poster.image_url} className="relative w-36 rounded-lg border border-[#E8EBE8] bg-white p-2">
                            <img
                              src={poster.image_url}
                              alt={poster.title || 'Shop hero poster'}
                              className="h-16 w-full rounded-md object-cover"
                            />
                            {(poster.eyebrow || poster.title || poster.description) && (
                              <p className="mt-1 truncate text-xs text-[#5C665D]">
                                {poster.eyebrow || poster.title || poster.description}
                              </p>
                            )}
                            {poster.image_url !== '/hero_bg_img.jpeg' && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="icon"
                                disabled={shopHeroPosterDeletingUrl === poster.image_url || shopHeroPosterUploading}
                                onClick={() => handleShopHeroPosterDelete(poster.image_url)}
                                className="absolute -right-2 -top-2 h-7 w-7 rounded-full"
                                aria-label="Remove shop hero poster"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                      <input
                        ref={shopHeroPosterInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleShopHeroPosterFilesSelected}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={shopHeroPosterUploading || Boolean(shopHeroPosterDeletingUrl)}
                        onClick={() => shopHeroPosterInputRef.current?.click()}
                        className="shrink-0"
                      >
                        <ImagePlus className="mr-2 h-4 w-4" />
                        Choose posters
                      </Button>
                      {shopHeroPosterDrafts.length > 0 && (
                        <div className="space-y-3 rounded-xl border border-[#E8EBE8] bg-[#FAFAF8] p-3">
                          {shopHeroPosterDrafts.map((draft, index) => (
                            <div key={`${draft.file.name}-${index}`} className="grid gap-2 rounded-lg bg-white p-3">
                              <p className="truncate text-sm font-medium text-[#1E231F]">{draft.file.name}</p>
                              <Input
                                value={draft.eyebrow}
                                maxLength={60}
                                disabled={shopHeroPosterUploading}
                                placeholder="Small label, e.g. Group marketplace"
                                aria-label={`Small label for ${draft.file.name}`}
                                onChange={(event) => updateShopHeroPosterDraft(index, { eyebrow: event.target.value })}
                              />
                              <Input
                                value={draft.title}
                                maxLength={120}
                                disabled={shopHeroPosterUploading}
                                placeholder="Headline, e.g. Buy, sell and access fast member loans in one place."
                                aria-label={`Headline for ${draft.file.name}`}
                                onChange={(event) => updateShopHeroPosterDraft(index, { title: event.target.value })}
                              />
                              <Textarea
                                value={draft.description}
                                maxLength={300}
                                rows={2}
                                disabled={shopHeroPosterUploading}
                                placeholder="Supporting text, e.g. Discover trusted sellers, place purchase requests, or request a quick loan."
                                aria-label={`Supporting text for ${draft.file.name}`}
                                onChange={(event) => updateShopHeroPosterDraft(index, { description: event.target.value })}
                              />
                            </div>
                          ))}
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={shopHeroPosterUploading}
                              onClick={() => {
                                setShopHeroPosterDrafts([]);
                                if (shopHeroPosterInputRef.current) shopHeroPosterInputRef.current.value = '';
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              disabled={shopHeroPosterUploading || Boolean(shopHeroPosterDeletingUrl)}
                              onClick={handleShopHeroPosterUpload}
                            >
                              {shopHeroPosterUploading ? 'Uploading...' : `Upload ${shopHeroPosterDrafts.length} poster${shopHeroPosterDrafts.length === 1 ? '' : 's'}`}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {announcementHistory.length > 0 && (
                  <div className="mt-6 border-t border-[#E8EBE8] pt-4">
                    <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#5C665D]">Previous announcements</h4>
                    <div className="space-y-3">
                      {announcementHistory.map((item) => (
                        <div key={item.id || `${item.message}-${item.updated_at}`} className="rounded-xl border border-[#E8EBE8] bg-[#FAFAF8] p-3">
                          <p className="whitespace-pre-wrap text-sm text-[#1E231F]">{item.message}</p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#5C665D]">{item.author || 'Treasurer'} • {new Date(item.updated_at).toLocaleString()}</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setAnnouncementText(item.message)}
                                className="text-xs font-medium text-[#2C5530] hover:underline"
                              >
                                Repost
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAnnouncement(item.id)}
                                className="text-xs font-medium text-[#D05A49] hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Pending Approvals */}
            {activeAdminPage === 'admin-panel' && (
            <div id="admin-panel" className="space-y-6 rounded-2xl border border-[#E8EBE8] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-semibold text-[#1E231F]">Admin Panel</h3>
                  <p className="text-sm text-[#5C665D]">Overview of pending approvals and treasury activity.</p>
                </div>
              </div>
              <div className="flex flex-col gap-6">
              {/* Pending Deposits */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <ArrowUpRight className="w-5 h-5 text-[#347242]" />
                    Pending Deposits ({stats?.pending_deposits || 0})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {deposits.filter(d => d.status === 'pending' && (depositMonthFilter === 'all' || d.month === depositMonthFilter)).map((d) => (
                    <div key={d.id} className="p-3 bg-[#FAFAF8] rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-[#1E231F]">{d.user_name}</span>
                        <span className="font-semibold text-[#347242] font-numbers">{formatCurrency(d.amount)}</span>
                      </div>
                      <p className="text-xs text-[#5C665D] mb-1">
                        {d.deposit_type === 'quick_loan_payment' ? 'Quick Loan Repayment' : d.deposit_type}
                        {d.quick_loan_borrower_name ? ` for ${d.quick_loan_borrower_name}` : ''}
                      </p>
                      {d.late_fee > 0 && (
                        <p className="text-xs text-[#D05A49] mb-2">Late fee: {formatCurrency(d.late_fee)}</p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveTransaction('deposits', d.id, true)}
                          className="flex-1 bg-[#347242] hover:bg-[#2C5530] text-xs"
                        >
                          Approve
                        </Button>
                        {d.deposit_type === 'savings' && d.late_fee > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApproveTransaction('deposits', d.id, true, true)}
                            className="flex-1 border-[#347242] text-[#347242] hover:bg-[#347242]/10 text-xs"
                          >
                            Approve & Deduct
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproveTransaction('deposits', d.id, false)}
                          className="flex-1 border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {deposits.filter(d => d.status === 'pending' && (depositMonthFilter === 'all' || d.month === depositMonthFilter)).length === 0 && (
                    <p className="text-center text-[#5C665D] py-4 text-sm">No pending deposits</p>
                  )}
                </CardContent>
              </Card>
            
              {/* Loans Awaiting Guarantor Approval */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-[#E8B25C]" />
                    Loans Awaiting Guarantor ({loans.filter(l => l.status === 'pending_guarantor').length})
                  </CardTitle>
                  <p className="text-xs text-[#5C665D]">Loans waiting for selected guarantor to approve</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loans.filter(l => l.status === 'pending_guarantor').map((l) => (
                    <div key={l.id} className="p-3 bg-[#FAFAF8] rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-[#1E231F]">{l.user_name}</span>
                        <span className="font-semibold text-[#D48C70] font-numbers">{formatCurrency(l.amount)}</span>
                      </div>
                      <p className="text-xs text-[#5C665D] mb-1">
                        <UserCheck className="w-3 h-3 inline mr-1" />
                        Guarantor: {l.guarantor_name}
                      </p>
                      <p className="text-xs text-[#5C665D] mb-2">
                        Total Due: <span className="font-semibold text-[#1E231F]">{formatCurrency(l.total_due || l.outstanding_balance || l.initial_total_due || l.amount * 1.03)}</span>
                      </p>
                      {l.reason && <p className="text-xs text-[#5C665D] mb-2 italic">Reason: "{l.reason}"</p>}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveTransaction('loans', l.id, true)}
                          className="flex-1 bg-[#347242] hover:bg-[#2C5530] text-xs"
                        >
                          Approve Directly
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproveTransaction('loans', l.id, false)}
                          className="flex-1 border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {loans.filter(l => l.status === 'pending_guarantor').length === 0 && (
                    <p className="text-center text-[#5C665D] py-4 text-sm">No loans awaiting guarantor</p>
                  )}
                </CardContent>
              </Card>
            
              {/* Pending Loans - awaiting admin (after guarantor approved) */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#D48C70]" />
                    Pending Loans ({loans.filter(l => l.status === 'pending_admin').length})
                  </CardTitle>
                  <p className="text-xs text-[#5C665D]">Only loans already approved by guarantor appear here</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loans.filter(l => l.status === 'pending_admin').map((l) => (
                    <div key={l.id} className="p-3 bg-[#FAFAF8] rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-[#1E231F]">{l.user_name}</span>
                        <span className="font-semibold text-[#D48C70] font-numbers">{formatCurrency(l.amount)}</span>
                      </div>
                      <p className="text-xs text-[#5C665D] mb-1">
                        <UserCheck className="w-3 h-3 inline mr-1" />
                        Guarantor: {l.guarantor_name} <span className="text-[#347242]">(approved)</span>
                      </p>
                      <p className="text-xs text-[#5C665D] mb-2">
                        Total Due: <span className="font-semibold text-[#1E231F]">{formatCurrency(l.total_due || l.outstanding_balance || l.initial_total_due || l.amount * 1.03)}</span>
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveTransaction('loans', l.id, true)}
                          className="flex-1 bg-[#347242] hover:bg-[#2C5530] text-xs"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproveTransaction('loans', l.id, false)}
                          className="flex-1 border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {loans.filter(l => l.status === 'pending_admin').length === 0 && (
                    <p className="text-center text-[#5C665D] py-4 text-sm">No pending loans</p>
                  )}
                </CardContent>
              </Card>
            
              {/* Pending Quick Loans */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#D48C70]" />
                    Pending Quick Loans ({quickLoans.filter(q => q.status === 'pending_treasurer').length})
                  </CardTitle>
                  <p className="text-xs text-[#5C665D]">Quick loan service requests awaiting treasurer review</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {quickLoans.filter(q => q.status === 'pending_treasurer').map((q) => (
                    <div key={q.id} className="p-3 bg-[#FAFAF8] rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-[#1E231F]">{q.loan_name}</span>
                        <span className="font-semibold text-[#D48C70] font-numbers">{formatCurrency(q.amount)}</span>
                      </div>
                      <p className="text-xs text-[#5C665D] mb-1">Officer: {q.officer_name || 'Unassigned'}</p>
                      <p className="text-xs text-[#5C665D] mb-2">Purpose: {q.purpose || 'N/A'}</p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveQuickLoan(q.id, true)}
                          className="flex-1 bg-[#347242] hover:bg-[#2C5530] text-xs"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproveQuickLoan(q.id, false)}
                          className="flex-1 border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {quickLoans.filter(q => q.status === 'pending_treasurer').length === 0 && (
                    <p className="text-center text-[#5C665D] py-4 text-sm">No pending quick loan requests</p>
                  )}
                </CardContent>
              </Card>

              {/* Pending Withdrawals */}
              <Card className="bg-white border border-[#E8EBE8] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-['Manrope'] text-[#1E231F] flex items-center gap-2">
                    <ArrowDownRight className="w-5 h-5 text-[#D05A49]" />
                    Pending Withdrawals ({stats?.pending_withdrawals || 0})
                  </CardTitle>
                  <p className="text-xs text-[#5C665D]">Full-withdrawal notices are visible below while the 60-day period runs; approval actions unlock only after it ends.</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {withdrawals.some(w => w.status === 'waiting_period' && w.withdrawal_type === 'leaving_group') && (
                    <div className="space-y-2 border-b border-[#E8EBE8] pb-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#5C665D]">
                        Full Withdrawal Notices ({withdrawals.filter(w => w.status === 'waiting_period' && w.withdrawal_type === 'leaving_group').length})
                      </p>
                      {withdrawals
                        .filter(w => w.status === 'waiting_period' && w.withdrawal_type === 'leaving_group')
                        .map((w) => {
                          const approvalDate = w.approval_available_at ? new Date(w.approval_available_at) : null;
                          const daysRemaining = approvalDate && !Number.isNaN(approvalDate.getTime())
                            ? Math.max(0, Math.ceil((approvalDate.getTime() - countdownNow) / (24 * 60 * 60 * 1000)))
                            : null;
                          return (
                            <div key={w.id} className="p-3 bg-[#FFF8EC] border border-[#F0D9A8] rounded-xl">
                              <div className="flex items-start justify-between gap-3 mb-2">
                                <span className="font-medium text-[#1E231F]">{w.user_name || 'Member'}</span>
                                <span className="font-semibold text-[#D48C70] font-numbers">{formatCurrency(w.amount)}</span>
                              </div>
                              <p className="text-xs text-[#5C665D]">
                                Savings: {formatCurrency(w.savings_amount)} · Development fee: {formatCurrency(w.development_fund_amount)}
                              </p>
                              {w.reason && <p className="text-xs text-[#5C665D] mt-1">Reason: {w.reason}</p>}
                              <p className="text-xs font-medium text-[#806126] mt-2">
                                {daysRemaining === null
                                  ? 'Waiting for the 60-day notice period'
                                  : daysRemaining > 0
                                    ? `Approval available in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} (${approvalDate.toLocaleDateString()})`
                                    : 'Notice complete; approval request is being prepared'}
                              </p>
                              <p className="text-[11px] text-[#5C665D] mt-1">
                                Requested {w.created_at ? new Date(w.created_at).toLocaleDateString() : 'date unavailable'} · No action is available during the notice period.
                              </p>
                            </div>
                          );
                        })}
                    </div>
                  )}
                  {withdrawals.filter(w => w.status === 'pending').map((w) => (
                    <div key={w.id} className="p-3 bg-[#FAFAF8] rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-[#1E231F]">{w.user_name}</span>
                        <span className="font-semibold text-[#D05A49] font-numbers">{formatCurrency(w.amount)}</span>
                      </div>
                      <p className="text-xs text-[#5C665D] mb-2">{w.withdrawal_type}</p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApproveTransaction('withdrawals', w.id, true)}
                          className="flex-1 bg-[#347242] hover:bg-[#2C5530] text-xs"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproveTransaction('withdrawals', w.id, false)}
                          className="flex-1 border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {withdrawals.filter(w => w.status === 'pending').length === 0 && (
                    <p className="text-center text-[#5C665D] py-4 text-sm">No pending withdrawals</p>
                  )}
                </CardContent>
              </Card>
              </div>
            </div>
            )}

            {activeAdminPage === 'active-loans' && (
              <div id="active-loans" className="w-full">
                <div className="space-y-3">
                  <p className="text-sm text-[#5C665D]">
                    Quick-loan repayments appear under Pending Deposits after the member submits them.
                  </p>
                  {loans.filter(l => l.status === 'approved' && !l.repaid && !l.is_quick_loan).map((l) => (
                    <div key={l.id} className="flex items-center justify-between p-4 bg-[#FAFAF8] rounded-xl">
                      <div>
                        <p className="font-medium text-[#1E231F]">{l.user_name}</p>
                        <p className="text-sm text-[#5C665D]">
                          Guarantor: {l.guarantor_name} • {l.months_elapsed ?? 0} months
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-[#D48C70] font-numbers">
                          Due: {formatCurrency(getLoanDisplayBalance(l))}
                        </p>
                        <p className="text-xs text-[#5C665D]">Paid: {formatCurrency(l.amount_repaid || 0)}</p>
                        <Button
                          size="sm"
                          onClick={() => handleRepayLoan(l.id)}
                          className="mt-2 bg-[#347242] hover:bg-[#2C5530]"
                        >
                          Record Payment
                        </Button>
                      </div>
                    </div>
                  ))}
                  {loans.filter(l => l.status === 'approved' && !l.repaid && !l.is_quick_loan).length === 0 && (
                    <p className="text-center text-[#5C665D] py-4">No active loans</p>
                  )}
                </div>
              </div>
            )}

            {/* Member Management (Treasurer only) */}
            {isTreasurer && activeAdminPage === 'member-management' && (
              <div id="member-management" className="w-full">
                <div className="admin-table-scroll overflow-x-auto rounded-xl border border-[#E8EBE8] bg-white shadow-sm">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[#E8EBE8] bg-[#FAFAF8]">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Member</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Patron</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Role</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Membership</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Guarantee Slots</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-[#5C665D]">Savings</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-[#5C665D]">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.filter(m => m.id !== user?.id).map((m) => {
                          // Calculate current guarantee count
                          const currentGuarantees = loans.filter(l => 
                            l.guarantor_id === m.id && 
                            ['pending_guarantor', 'pending_admin', 'approved'].includes(l.status) && 
                            !l.repaid
                          ).length;
                          const maxGuarantees = m.max_guarantees ?? 2;
                          const slotsText = `${currentGuarantees}/${maxGuarantees} slots`;
                          
                          return (
                        <tr key={m.id} className="border-b border-[#E8EBE8] hover:bg-[#F5F7F5]">
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#1E231F]">
                                <VerifiedMemberName name={m.name} verified={m.is_verified} />
                              </p>
                              <p className="text-xs text-[#5C665D]">{m.email}</p>
                            </td>
                            <td className="py-3 px-4 text-sm text-[#5C665D]">{m.patron?.name || '-'}</td>
                            <td className="py-3 px-4">
                              <select
                                value={m.role}
                                onChange={(e) => handleSetRole(m.id, e.target.value)}
                                disabled={m.role === 'super_admin' || m.role === 'treasurer'}
                                className="text-sm border border-[#E8EBE8] rounded-lg px-2 py-1 bg-white"
                              >
                                <option value="member">Member</option>
                                <option value="seller">Seller</option>
                                <option value="admin">Admin</option>
                                <option value="super_admin" disabled>Treasurer</option>
                                <option value="treasurer" disabled>Treasurer</option>
                              </select>
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={m.membership_type}
                                onChange={(e) => handleSetMembership(m.id, e.target.value)}
                                className="text-sm border border-[#E8EBE8] rounded-lg px-2 py-1 bg-white"
                              >
                                <option value="ordinary">Ordinary</option>
                                <option value="premium">Premium</option>
                                <option value="seller">Seller</option>
                              </select>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <span className={`text-sm font-medium ${
                                  currentGuarantees >= maxGuarantees ? 'text-[#D05A49]' : 'text-[#347242]'
                                }`}>
                                  {slotsText}
                                </span>
                                <input
                                  type="number"
                                  value={maxGuarantees}
                                  onChange={(e) => handleSetMaxGuarantees(m.id, parseInt(e.target.value) || 0)}
                                  min="0"
                                  className="text-sm border border-[#E8EBE8] rounded-lg px-2 py-1 bg-white w-16 text-center"
                                />
                              </div>
                            </td>
                            <td className="py-3 px-4 font-numbers text-[#347242]">
                              {formatCurrency(m.total_savings)}
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenDepositForMember(m.id)}
                                className="border-[#2C5530] text-[#2C5530] hover:bg-[#2C5530]/10"
                              >
                                Deposit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteMember(m.id)}
                                className="border-[#D05A49] text-[#D05A49] hover:bg-[#D05A49]/10"
                              >
                                Delete
                              </Button>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      {showWhatsAppGroupButton && (
        <div
          className="fixed right-3 z-40 sm:right-4"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 4.5rem)' }}
        >
          <a
            href="https://chat.whatsapp.com/EBGlr8vO8eA5dey2q5Qh91?s=sh&p=a&iam=2"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join the Class One Savings WhatsApp group"
            data-testid="whatsapp-group-link"
            className="inline-flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-4 pr-11 font-semibold text-white shadow-lg transition-colors hover:bg-[#1FAE53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Join WhatsApp Group</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => setShowWhatsAppGroupButton(false)}
            aria-label="Close WhatsApp group button"
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/15 text-white transition-colors hover:bg-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <AdminTableFloatingScrollbar />
    </div>
  );
};

export default Dashboard;
