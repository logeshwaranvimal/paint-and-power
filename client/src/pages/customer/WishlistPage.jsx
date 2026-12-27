import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { addToCart } from '../../store/cartSlice';
import { setCartDrawerOpen } from '../../store/uiSlice';
import { toggleWishlist } from '../../store/wishlistSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';
import { SEOHead } from '../../components/common/SEOHead';
import { EmptyState } from '../../components/common/UIComponents';

export function WishlistPage() {
  const dispatch = useDispatch();
  const products = useSelector((s) => s.wishlist.products);

  const handleMoveToCart = async (product) => {
    const defaultVariant = product.variants?.find((v) => v.stock > 0) || null;
    const res = await dispatch(addToCart({ product, variant: defaultVariant, quantity: 1 }));
    if (addToCart.fulfilled.match(res)) {
      await dispatch(toggleWishlist(product));
      toast.success('Moved to cart');
      dispatch(setCartDrawerOpen(true));
    } else {
      toast.error(res.payload || 'Out of stock');
    }
  };

  return (
    <div className="container-app py-8 sm:py-12">
      <SEOHead title="My Wishlist" noIndex />
      <h1 className="mb-6 text-2xl font-bold text-navy sm:text-3xl">
        My Wishlist ({products.length})
      </h1>

      {products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save paints, lighting, and tools you want to compare or buy later."
          action={
            <Link to="/shop" className="btn-primary">
              Browse Products
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <div key={product._id} className="card flex flex-col overflow-hidden">
              <Link to={`/product/${product.slug}`} className="aspect-square bg-slate-100">
                <img
                  src={getPrimaryImage(product)}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <Link to={`/product/${product.slug}`} className="mb-1 line-clamp-2 text-sm font-semibold text-navy hover:text-primary">
                  {product.name}
                </Link>
                <p className="mb-4 text-lg font-bold text-navy">{formatINR(product.pricePaise)}</p>
                <div className="mt-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(product)}
                    className="btn-primary flex-1 py-2 text-xs"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" /> Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(toggleWishlist(product))}
                    aria-label="Remove from wishlist"
                    className="rounded-lg border border-slate-200 px-2.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
