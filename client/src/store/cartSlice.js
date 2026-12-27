import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getApiErrorMessage } from '../services/api';

const GUEST_CART_KEY = 'pp_guest_cart';

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function computeGuestSummary(items, freeThresholdPaise = 249900, shippingPaise = 14900) {
  let subtotalPaise = 0;
  let itemCount = 0;
  for (const item of items) {
    subtotalPaise += (item.unitPricePaise || 0) * item.quantity;
    itemCount += item.quantity;
  }
  const shippingChargePaise =
    subtotalPaise === 0 ? 0 : subtotalPaise >= freeThresholdPaise ? 0 : shippingPaise;
  const taxPaise = Math.round((subtotalPaise * 18) / 118);
  return {
    items,
    itemCount,
    subtotalPaise,
    totalMrpSavingsPaise: 0,
    discountPaise: 0,
    shippingChargePaise,
    freeShippingThresholdPaise: freeThresholdPaise,
    taxRatePercent: 18,
    taxPaise,
    totalPaise: subtotalPaise + shippingChargePaise,
    appliedCoupon: null,
    couponMessage: null,
    hasUnavailableItems: false,
  };
}

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { getState, rejectWithValue }) => {
  const { auth } = getState();
  if (!auth.isAuthenticated) {
    return computeGuestSummary(loadGuestCart());
  }
  try {
    const res = await api.get('/cart');
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const mergeGuestCart = createAsyncThunk('cart/merge', async (_, { rejectWithValue }) => {
  const guestItems = loadGuestCart();
  try {
    if (guestItems.length > 0) {
      const payload = guestItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId || null,
        quantity: i.quantity,
      }));
      const res = await api.post('/cart/merge', { items: payload });
      saveGuestCart([]);
      return res.data.data.cart;
    }
    const res = await api.get('/cart');
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const addToCart = createAsyncThunk(
  'cart/add',
  async ({ product, variant = null, quantity = 1 }, { getState, rejectWithValue }) => {
    const { auth } = getState();
    const variantId = variant?._id || null;

    if (!auth.isAuthenticated) {
      const items = loadGuestCart();
      const idx = items.findIndex(
        (i) => i.productId === product._id && (i.variantId || null) === variantId
      );
      const unitPricePaise = variant ? variant.pricePaise : product.pricePaise;
      const originalUnitPricePaise = variant
        ? variant.originalPricePaise || null
        : product.originalPricePaise || null;
      const maxStock = variant ? variant.stock : product.stock;
      if (maxStock <= 0) return rejectWithValue('This product is out of stock.');

      const image =
        product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';

      if (idx >= 0) {
        const nextQty = Math.min(maxStock, items[idx].quantity + quantity);
        items[idx] = { ...items[idx], quantity: nextQty, lineTotalPaise: unitPricePaise * nextQty };
      } else {
        const qty = Math.min(maxStock, quantity);
        items.push({
          id: `${product._id}:${variantId || 'base'}`,
          productId: product._id,
          variantId,
          name: product.name,
          slug: product.slug,
          sku: variant ? variant.sku : product.sku,
          variantLabel: variant ? variant.label : '',
          brandName: product.brandId?.name || '',
          categoryName: product.categoryId?.name || '',
          image,
          unitPricePaise,
          originalUnitPricePaise,
          quantity: qty,
          stock: maxStock,
          isOutOfStock: false,
          exceedsStock: false,
          lineTotalPaise: unitPricePaise * qty,
        });
      }
      saveGuestCart(items);
      return computeGuestSummary(items);
    }

    try {
      const res = await api.post('/cart/items', {
        productId: product._id,
        variantId,
        quantity,
      });
      return res.data.data.cart;
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Could not add item to cart.'));
    }
  }
);

export const updateCartQty = createAsyncThunk(
  'cart/updateQty',
  async ({ itemId, quantity }, { getState, rejectWithValue }) => {
    const { auth } = getState();
    if (!auth.isAuthenticated) {
      const items = loadGuestCart().map((i) => {
        if (i.id !== itemId) return i;
        const clamped = Math.max(1, Math.min(i.stock || 99, quantity));
        return { ...i, quantity: clamped, lineTotalPaise: i.unitPricePaise * clamped };
      });
      saveGuestCart(items);
      return computeGuestSummary(items);
    }
    try {
      const res = await api.patch(`/cart/items/${itemId}`, { quantity });
      return res.data.data.cart;
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Could not update quantity.'));
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/remove',
  async (itemId, { getState, rejectWithValue }) => {
    const { auth } = getState();
    if (!auth.isAuthenticated) {
      const items = loadGuestCart().filter((i) => i.id !== itemId);
      saveGuestCart(items);
      return computeGuestSummary(items);
    }
    try {
      const res = await api.delete(`/cart/items/${itemId}`);
      return res.data.data.cart;
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err));
    }
  }
);

export const clearCartAll = createAsyncThunk('cart/clear', async (_, { getState, rejectWithValue }) => {
  const { auth } = getState();
  if (!auth.isAuthenticated) {
    saveGuestCart([]);
    return computeGuestSummary([]);
  }
  try {
    const res = await api.delete('/cart');
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

export const applyCartCoupon = createAsyncThunk('cart/applyCoupon', async (code, { rejectWithValue }) => {
  try {
    const res = await api.post('/cart/coupon', { code });
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err, 'Invalid coupon code.'));
  }
});

export const removeCartCoupon = createAsyncThunk('cart/removeCoupon', async (_, { rejectWithValue }) => {
  try {
    const res = await api.delete('/cart/coupon');
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(getApiErrorMessage(err));
  }
});

const emptyCart = computeGuestSummary([]);

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    ...emptyCart,
    loading: false,
    error: null,
  },
  reducers: {
    resetCartState(state) {
      Object.assign(state, emptyCart, { loading: false, error: null });
    },
    hydrateGuestCart(state) {
      Object.assign(state, computeGuestSummary(loadGuestCart()));
    },
  },
  extraReducers: (builder) => {
    const setSummary = (state, action) => {
      state.loading = false;
      state.error = null;
      Object.assign(state, action.payload);
    };
    const setPending = (state) => {
      state.loading = true;
      state.error = null;
    };
    const setRejected = (state, action) => {
      state.loading = false;
      state.error = action.payload;
    };

    for (const thunk of [
      fetchCart,
      mergeGuestCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCartAll,
      applyCartCoupon,
      removeCartCoupon,
    ]) {
      builder
        .addCase(thunk.pending, setPending)
        .addCase(thunk.fulfilled, setSummary)
        .addCase(thunk.rejected, setRejected);
    }
  },
});

export const { resetCartState, hydrateGuestCart } = cartSlice.actions;
export default cartSlice.reducer;
