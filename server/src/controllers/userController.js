import { Address, User } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/http.js';

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { user: req.user.toSafeJSON() } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { firstName, lastName, phone } },
    { new: true, runValidators: true }
  );
  return sendSuccess(res, {
    message: 'Profile updated successfully.',
    data: { user: user.toSafeJSON() },
  });
});

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });
  return sendSuccess(res, { data: { addresses } });
});

export const createAddress = asyncHandler(async (req, res) => {
  const count = await Address.countDocuments({ userId: req.user._id });
  const shouldBeDefault = req.body.isDefault || count === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    ...req.body,
    userId: req.user._id,
    isDefault: shouldBeDefault,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Address saved.',
    data: { address },
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, userId: req.user._id });
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  if (req.body.isDefault) {
    await Address.updateMany(
      { userId: req.user._id, _id: { $ne: address._id } },
      { $set: { isDefault: false } }
    );
  }

  Object.assign(address, req.body);
  await address.save();

  return sendSuccess(res, {
    message: 'Address updated.',
    data: { address },
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  if (address.isDefault) {
    const nextAddress = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  return sendSuccess(res, { message: 'Address deleted.' });
});
