import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema({
  weight: { type: String, required: true }, // e.g., '250g', '500g', '1kg'
  price: { type: Number, required: true },
  stock: { type: Number, required: true, default: 0 }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    required: true, 
    enum: ['Chicken', 'Mutton', 'Seafood', 'Beef'] 
  },
  image: { type: String, required: true },
  variants: [variantSchema],
  isBestSeller: { type: Boolean, default: false },
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);
export default Product;
