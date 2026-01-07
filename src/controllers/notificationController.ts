import webpush from 'web-push';
import Subscription from '../models/Subscription';
import User from '../models/User';
import dotenv from 'dotenv';

dotenv.config();

// Configure VAPID keys
const publicVapidKey = process.env.VAPID_PUBLIC_KEY || process.env.Generic_VAPID_PUBLIC_KEY;
const privateVapidKey = process.env.VAPID_PRIVATE_KEY || process.env.Generic_VAPID_PRIVATE_KEY;

if (!publicVapidKey || !privateVapidKey) {
    console.error("VAPID Keys are missing in environment variables!");
} else {
    webpush.setVapidDetails(
        'mailto:admin@example.com', // Replace with your real email
        publicVapidKey,
        privateVapidKey
    );
}

// 1. Subscribe User (Admin)
export const subscribeUser = async (req: any, res: any) => {
    const { subscription } = req.body;
    const userId = req.user._id;

    if (!subscription) {
        return res.status(400).json({ message: 'Subscription object is required' });
    }

    try {
        // Upsert logic: if endpoint exists for this user, don't duplicate
        await Subscription.findOneAndUpdate(
            { endpoint: subscription.endpoint }, // find by unique endpoint
            { 
                user: userId,
                endpoint: subscription.endpoint,
                keys: subscription.keys
            },
            { upsert: true, new: true }
        );

        res.status(201).json({ message: 'Subscription saved successfully' });
    } catch (error) {
        console.error('Error saving subscription:', error);
        res.status(500).json({ message: 'Failed to save subscription' });
    }
};

// 2. Send Notification Service
export const sendNotificationToAdmins = async (payload: any) => {
    try {
        // Find all admins
        const admins = await User.find({ role: 'admin' });
        const adminIds = admins.map(admin => admin._id);

        // Find all subscriptions for these admins
        const subscriptions = await Subscription.find({ user: { $in: adminIds } });

        const notificationPayload = JSON.stringify(payload);

        // Send push to all subscriptions
        const promises = subscriptions.map(sub => {
            const pushConfig = {
                endpoint: sub.endpoint,
                keys: {
                    p256dh: sub.keys?.p256dh as string,
                    auth: sub.keys?.auth as string
                }
            };
            
            return webpush.sendNotification(pushConfig, notificationPayload)
                .catch(err => {
                    console.error('Error sending notification to endpoint', sub.endpoint, err);
                    if (err.statusCode === 410 || err.statusCode === 404) {
                        // Subscription has expired or is no longer valid
                        return Subscription.deleteOne({ _id: sub._id });
                    }
                });
        });

        await Promise.all(promises);
        console.log(`Notification sent to ${subscriptions.length} admin devices.`);

    } catch (error) {
        console.error('Error in sendNotificationToAdmins:', error);
    }
};
