import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getApiErrorMessage } from '../services/api';

const GUEST_WISHLIST_KEY = 'pp_guest_wishlist';

function loadGuestWishlist() {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveGuestWishlist(products) {
  try {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(products));
  } catch {
    // ignore
  }
}

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { getState, rejectWithValue }) => {
  const { auth } = getState();
  if (!auth.isAuthenticated) {
    return loadGuestWishlist();
  }
  try {
    const res = await api.get('/wishlist');
    return res.data.data.products || [];
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const mergeGuestWishlist = createAsyncThunk('wishlist/merge', async (_, { rejectWithValue }) => {
  const guest = loadGuestWishlist();
  try {
    if (guest.length > 0) {
      const productIds = guest.map((p) => p._id);
      const res = await api.post('/wishlist/merge', { productIds });
      saveGuestWishlist([]);
      return res.data.data.products || [];
    }
    const res = await api.get('/wishlist');
    return res.data.data.products || [];
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const toggleWishlist = createAsyncThunk(
  'wishlist/toggle',
  async (product, { getState, rejectWithValue }) => {
    const { auth, wishlist } = getState();
    const exists = wishlist.products.some((p) => p._id === product._id);

    if (!auth.isAuthenticated) {
      const current = loadGuestWishlist();
      const next = exists
        ? current.filter((p) => p._id !== product._id)
        : [product, ...current.filter((p) => p._id !== product._id)];
      saveGuestWishlist(next);
      return { products: next, added: !exists };
    }

    try {
      const res = exists
        ? await api.delete(`/wishlist/items/${product._id}`)
        : await api.post('/wishlist/items', { productId: product._id });
      return { products: res.data.data.products || [], added: !exists };
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err));
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    products: [],
    loading: false,
  },
  reducers: {
    clearWishlistLocal(state) {
      state.products = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(mergeGuestWishlist.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        state.products = action.payload.products;
      });
  },
});

export const { clearWishlistLocal } = wishlistSlice.actions;
export default wishlistSlice.reducer;
