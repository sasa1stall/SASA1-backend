import { Request, Response } from 'express';
import Order from '../models/Order';
import Product from '../models/Product';

import { sendNotificationToAdmins } from './notificationController';

export const addOrderItems = async (req: Request | any, res: Response) => {
  const { orderItems, shippingAddress, paymentMethod, totalPrice } = req.body;

  if (orderItems && orderItems.length === 0) {
    res.status(400).json({ message: 'No order items' });
    return;
  }

  try {
    // Check stock availability for all items before creating order
    for (const item of orderItems) {
      const product = await Product.findById(item.product);
      if (!product) {
        res.status(404).json({ message: `Product ${item.name} not found` });
        return;
      }

      // Find the matching variant
      const variant = product.variants.find((v: any) => v.weight === item.selectedVariant?.weight);
      if (!variant) {
        res.status(400).json({ message: `Variant ${item.selectedVariant?.weight} for ${item.name} not found` });
        return;
      }

      // Check if sufficient stock is available
      if (variant.stock < item.qty) {
        res.status(400).json({ 
          message: `Insufficient stock for ${item.name} (${item.selectedVariant?.weight}). Available: ${variant.stock}, Requested: ${item.qty}` 
        });
        return;
      }
    }

    // All stock checks passed, now decrease stock for each item
    for (const item of orderItems) {
      await Product.findOneAndUpdate(
        { 
          _id: item.product,
          'variants.weight': item.selectedVariant?.weight
        },
        { 
          $inc: { 'variants.$.stock': -item.qty }
        }
      );
    }

    // Create the order
    const order = new Order({
      orderItems,
      user: req.user._id,
      shippingAddress,
      paymentMethod,
      totalPrice,
      status: 'Pending'
    });

    const createdOrder = await order.save();

    // Notify Admins
    sendNotificationToAdmins({
        title: 'New Order Received! 🍖',
        body: `Order #${createdOrder._id} for ₹${totalPrice} has been placed.`,
        url: `/admin/orders` // Link to open when clicked
    });

    res.status(201).json(createdOrder);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Failed to create order' });
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (order) {
    res.json(order);
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};

export const getMyOrders = async (req: Request | any, res: Response) => {
  const orders = await Order.find({ user: req.user._id });
  res.json(orders);
};

export const getOrders = async (req: Request, res: Response) => {
  const orders = await Order.find({}).populate('user', 'id name');
  res.json(orders);
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);

  if (order) {
    order.status = status;
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};
