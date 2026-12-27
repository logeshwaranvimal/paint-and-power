import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { registerUser } from '../../store/authSlice';
import { mergeGuestCart } from '../../store/cartSlice';
import { mergeGuestWishlist } from '../../store/wishlistSlice';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SEOHead } from '../../components/common/SEOHead';

const schema = z
  .object({
    firstName: z.string().trim().min(2, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Please accept the terms & conditions' }),
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((s) => s.auth);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setServerError('');
    const res = await dispatch(registerUser(data));
    if (registerUser.fulfilled.match(res)) {
      await Promise.all([dispatch(mergeGuestCart()), dispatch(mergeGuestWishlist())]);
      toast.success('Account created! Welcome to Paint & Power.');
      navigate('/');
    } else {
      setServerError(res.payload?.message || 'Registration failed.');
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-4 py-12">
      <SEOHead title="Create Account" noIndex />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-lg p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <h1 className="mt-4 text-2xl font-bold text-navy">Create Your Account</h1>
          <p className="mt-1 text-sm text-muted">Fast checkout, saved addresses, and order tracking.</p>
        </div>

        {serverError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-danger">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">First Name</label>
              <input {...register('firstName')} className="input-field" placeholder="Arjun" />
              {errors.firstName && <p className="mt-1 text-xs text-danger">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="label-text">Last Name</label>
              <input {...register('lastName')} className="input-field" placeholder="Nair" />
              {errors.lastName && <p className="mt-1 text-xs text-danger">{errors.lastName.message}</p>}
            </div>
          </div>

          <div>
            <label className="label-text">Email Address</label>
            <input type="email" {...register('email')} className="input-field" placeholder="arjun@example.com" />
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label-text">Mobile Number</label>
            <input {...register('phone')} className="input-field" placeholder="9876543210" />
            {errors.phone && <p className="mt-1 text-xs text-danger">{errors.phone.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Password</label>
              <input type="password" {...register('password')} className="input-field" placeholder="Min 8 chars, A-z, 0-9" />
              {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
            </div>
            <div>
              <label className="label-text">Confirm Password</label>
              <input type="password" {...register('confirmPassword')} className="input-field" placeholder="Re-enter password" />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600">
            <input type="checkbox" {...register('acceptTerms')} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary" />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="text-primary hover:underline">Terms &amp; Conditions</Link>{' '}
              and{' '}
              <Link to="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>.
            </span>
          </label>
          {errors.acceptTerms && <p className="text-xs text-danger">{errors.acceptTerms.message}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
