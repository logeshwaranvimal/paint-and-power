import { createSlice } from '@reduxjs/toolkit';

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: {
    step: 1,
    customerInfo: { name: '', email: '', phone: '' },
    selectedAddressId: null,
    deliveryMethod: 'Standard Delivery',
    paymentMethod: 'COD',
    notes: '',
    idempotencyKey: null,
  },
  reducers: {
    setCheckoutStep(state, action) {
      state.step = action.payload;
    },
    updateCheckoutState(state, action) {
      Object.assign(state, action.payload);
    },
    resetCheckout(state) {
      state.step = 1;
      state.selectedAddressId = null;
      state.paymentMethod = 'COD';
      state.notes = '';
      state.idempotencyKey = null;
    },
  },
});

export const { setCheckoutStep, updateCheckoutState, resetCheckout } = checkoutSlice.actions;
export default checkoutSlice.reducer;
