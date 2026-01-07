import { Request, Response } from 'express';
import Order from '../models/Order';

import { sendNotificationToAdmins } from './notificationController';

export const addOrderItems = async (req: Request | any, res: Response) => {
  const { orderItems, shippingAddress, paymentMethod, totalPrice } = req.body;

  if (orderItems && orderItems.length === 0) {
    res.status(400).json({ message: 'No order items' });
    return;
  } else {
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
