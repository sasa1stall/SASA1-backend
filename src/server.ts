  import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
// import xss from 'xss-clean';
import rateLimit from 'express-rate-limit';
import hpp from 'hpp';
import connectDB from './config/db';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes'; 
import orderRoutes from './routes/orderRoutes';
import cartRoutes from './routes/cartRoutes';
import notificationRoutes from './routes/notificationRoutes';

dotenv.config();

connectDB();

const app = express();

// Security Middleware
app.use(helmet()); 

// CORS must be before Rate Limiting so OPTIONS requests work
const allowedOrigins = [
  'http://localhost:5173', 
  'http://localhost:5174', 
  'http://localhost:5175', 
  'http://localhost:4173'
];

if (process.env.FRONTEND_URL) {
  // Remove trailing slash if present (e.g., https://site.com/ -> https://site.com)
  allowedOrigins.push(process.env.FRONTEND_URL.replace(/\/$/, ''));
}

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true 
})); 

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, 
  max: 500, // Increased for dev testing
  message: 'Too many requests from this IP, please try again after 10 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

app.use(express.json());
app.use(cookieParser());

// Sanitize after parsing
app.use(mongoSanitize());
app.use(hpp());

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes); 
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/notifications', notificationRoutes);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

export default app;
