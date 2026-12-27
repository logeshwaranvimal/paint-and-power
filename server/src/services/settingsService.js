import { StoreSettings } from '../models/index.js';
import { DEFAULT_STORE_SETTINGS } from '../constants/index.js';
import { env } from '../config/env.js';

export async function getStoreSettings() {
  let settings = await StoreSettings.findOne({ key: 'default' }).lean();
  if (!settings) {
    settings = await StoreSettings.create(DEFAULT_STORE_SETTINGS);
    settings = settings.toObject();
  }
  return {
    ...settings,
    razorpayEnabled: Boolean(env.razorpayEnabled),
    smtpEnabled: Boolean(env.smtpEnabled),
  };
}
