import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../services/api';

export const fetchPublicSettings = createAsyncThunk('ui/fetchSettings', async () => {
  const res = await api.get('/settings/public');
  return res.data.data.settings;
});

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    cartDrawerOpen: false,
    mobileMenuOpen: false,
    searchOpen: false,
    announcementDismissed: false,
    authModal: null, // null | 'login' | 'register'
    quickViewProduct: null,
    settings: {
      storeName: 'Paint & Power',
      tagline: 'Color Your World. Power Your Life.',
      supportEmail: 'support@paintandpower.example',
      supportPhone: '+91-00000-00000',
      businessAddress: 'Demo Industrial Estate, Phase II, Bengaluru, Karnataka 560058, India',
      isDemoContact: true,
      freeShippingThresholdPaise: 249900,
      standardShippingChargePaise: 14900,
      taxRatePercent: 18,
      announcementBar: {
        enabled: true,
        message: 'Free delivery across India on orders above ₹2,499! Use code WELCOME10 for 10% off.',
        ctaLabel: 'Shop Offers',
        ctaLink: '/offers',
      },
      returnPolicyDays: 7,
      codEnabled: true,
      razorpayEnabled: false,
    },
  },
  reducers: {
    setCartDrawerOpen(state, action) {
      state.cartDrawerOpen = action.payload;
    },
    setMobileMenuOpen(state, action) {
      state.mobileMenuOpen = action.payload;
    },
    setSearchOpen(state, action) {
      state.searchOpen = action.payload;
    },
    dismissAnnouncement(state) {
      state.announcementDismissed = true;
    },
    setAuthModal(state, action) {
      state.authModal = action.payload;
    },
    setQuickViewProduct(state, action) {
      state.quickViewProduct = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchPublicSettings.fulfilled, (state, action) => {
      if (action.payload) {
        state.settings = action.payload;
      }
    });
  },
});

export const {
  setCartDrawerOpen,
  setMobileMenuOpen,
  setSearchOpen,
  dismissAnnouncement,
  setAuthModal,
  setQuickViewProduct,
} = uiSlice.actions;
export default uiSlice.reducer;
