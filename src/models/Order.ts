import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderItems: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      name: { type: String, required: true },
      image: { type: String, required: true },
      weight: { type: String, required: true },
      qty: { type: Number, required: true },
      price: { type: Number, required: true },
    }
  ],
  shippingAddress: {
    fullName: { type: String, required: true }, // Changed from 'address' to detailed structure if needed, or simple string? User said "Name, Phone, Delivery Address"
    phone: { type: String, required: true },
    address: { type: String, required: true },
  },
  paymentMethod: { type: String, default: 'COD' },
  totalPrice: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['Pending', 'Cutting', 'Out for Delivery', 'Delivered'], 
    default: 'Pending' 
  },
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;
