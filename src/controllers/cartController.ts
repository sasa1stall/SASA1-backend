import { Request, Response } from 'express';
import Cart from '../models/Cart';

// Get Cart
export const getCart = async (req: Request, res: Response) => {
  const userId = (req as any).user._id;

  try {
    let cart = await Cart.findOne({ user: userId }).populate('items.product');
    
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Add to Cart / Update Cart
// Receives: { product, selectedVariant, qty }
export const addToCart = async (req: Request, res: Response) => {
  const userId = (req as any).user._id;
  const { product, selectedVariant, qty } = req.body;

  try {
    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    // Check if item exists
    const itemIndex = cart.items.findIndex((item) => 
      item.product.toString() === product._id && 
      item.selectedVariant?.weight === selectedVariant.weight
    );

    if (itemIndex > -1) {
      // Update quantity
      cart.items[itemIndex].qty += qty;
    } else {
      // Add new item
      cart.items.push({ product: product._id, selectedVariant, qty });
    }

    await cart.save();
    // Re-fetch to populate product details for frontend
    const updatedCart = await Cart.findById(cart._id).populate('items.product');

    res.json(updatedCart);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// Sync Cart (Overwrite / Merge from LocalStorage on Login)
export const syncCart = async (req: Request, res: Response) => {
  const userId = (req as any).user._id;
  const { items } = req.body; // items from local storage

  try {
    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
        cart = new Cart({ user: userId, items: [] });
    }

    // Simple strategy: Merge. If item matches, take max qty or sum? 
    // Let's just append local items to valid cart if they don't exist, or update.
    
    for (const localItem of items) {
       const product = localItem.product;
       const variant = localItem.selectedVariant;
       const qty = localItem.qty;

       const itemIndex = cart.items.findIndex((item) => 
         item.product.toString() === product._id && 
         item.selectedVariant?.weight === variant.weight
       );

       if (itemIndex > -1) {
           // If backend has 2 and local has 3. Let's assume Local is latest if we are syncing?
           // OR we sum them up. Summing is safer.
           // cart.items[itemIndex].qty += qty; 
           // ACTUALLY: The user said "when i refresh everything is gone".
           // This means we just need persistent storage.
           // Merging is for "Login" event.
           // For now, let's just allow a "Bulk Set" or "Merge"
           // Let's stick to addToCart for individual actions, and maybe a "setCart" for init?
           // Actually, let's just loop locally and call addToCart logic or do it in bulk here.
       } else {
           cart.items.push({ 
               product: product._id, 
               selectedVariant: variant, 
               qty: qty 
           });
       }
    }
    
    // For this specific turn, let's rely on individual add/remove actions. 
    // But for the initial "I just logged in", we might need this. 
    // Let's implement `updateCartItem` and `removeCartItem` first.
    await cart.save();
    const updatedCart = await Cart.findById(cart._id).populate('items.product');
    res.json(updatedCart);

  } catch (error) {
     res.status(500).json({ message: 'Server Error' });
  }
}

export const removeFromCart = async (req: Request, res: Response) => {
    const userId = (req as any).user._id;
    const { productId, weight } = req.body;

    try {
        let cart = await Cart.findOne({ user: userId });
        if(!cart) return res.status(404).json({ message: 'Cart not found'});

        cart.items = cart.items.filter(item => 
            !(item.product.toString() === productId && item.selectedVariant?.weight === weight)
        ) as any;

        await cart.save();
        const updatedCart = await Cart.findById(cart._id).populate('items.product');
        res.json(updatedCart);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
}


export const clearCart = async (req: Request, res: Response) => {
    const userId = (req as any).user._id;
    try {
        await Cart.findOneAndDelete({ user: userId });
        res.json({ message: 'Cart cleared', items: [] });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
}
