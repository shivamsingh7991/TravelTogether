# Travel Together - Full Stack MERN Application

A production-ready full-stack web application that connects travelers who want to explore destinations together based on budget, destination, travel dates, and personal preferences.

## 🚀 Features

### Core Features
- **User Authentication** - JWT-based secure authentication with bcrypt password hashing
- **User Profiles** - Complete profile management with travel preferences
- **Travel Plans** - Create, update, delete travel plans with detailed preferences
- **Smart Matching** - Algorithm-based matching with compatibility scoring
- **Real-Time Chat** - Socket.IO powered instant messaging between matched users
- **Safety Features** - User reporting, blocking, and verification

### Technical Features
- Fully responsive UI with Tailwind CSS
- Real-time online/offline status
- Email verification system
- Dark mode support
- Notification system

## 📁 Project Structure

```
TravellTogether/
├── backend/
│   ├── config/           # Database & environment configuration
│   ├── controllers/      # Route controllers
│   ├── middleware/       # Auth & validation middleware
│   ├── models/           # MongoDB Mongoose schemas
│   ├── routes/           # API routes
│   ├── services/         # Business logic & algorithms
│   ├── socket/           # Socket.IO handlers
│   ├── utils/            # Utility functions
│   └── server.js         # Entry point
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/   # Reusable UI components
│       ├── context/      # React Context providers
│       ├── hooks/        # Custom React hooks
│       ├── pages/        # Page components
│       ├── services/     # API services
│       └── utils/        # Utility functions
└── README.md
```

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Nodemailer** - Email service

### Frontend
- **React.js** - UI library
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Socket.IO Client** - Real-time communication
- **React Context API** - State management

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Configure your .env file with your MongoDB URI and other settings
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Configure your .env file
npm start
```

### Environment Variables

#### Backend (.env)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/travel-together
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
CLIENT_URL=http://localhost:3000
```

#### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## 📡 API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/verify-email/:token` | Verify email |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password/:token` | Reset password |

### User Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/profile` | Get current user profile |
| PUT | `/api/users/profile` | Update user profile |
| GET | `/api/users/:id` | Get user by ID |
| POST | `/api/users/block/:id` | Block a user |
| POST | `/api/users/report/:id` | Report a user |

### Travel Plans
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/travel-plans` | Create travel plan |
| GET | `/api/travel-plans` | Get user's travel plans |
| GET | `/api/travel-plans/:id` | Get specific travel plan |
| PUT | `/api/travel-plans/:id` | Update travel plan |
| DELETE | `/api/travel-plans/:id` | Delete travel plan |

### Matching
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/matches/find` | Find matching users |
| POST | `/api/matches/request/:id` | Send match request |
| PUT | `/api/matches/:id/accept` | Accept match request |
| PUT | `/api/matches/:id/reject` | Reject match request |
| DELETE | `/api/matches/:id` | Unmatch user |

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chat/:matchId` | Get chat messages |
| POST | `/api/chat/:matchId` | Send message |

## 🔒 Security Features

- JWT token-based authentication
- Password hashing with bcrypt (salt rounds: 12)
- Input validation and sanitization
- Rate limiting
- CORS configuration
- HTTP-only cookies option
- Email verification
- User reporting and blocking

## 🎯 Matching Algorithm

The matching algorithm considers:
1. **Destination Proximity** (30%) - Same or nearby destinations
2. **Date Overlap** (25%) - Overlapping travel dates
3. **Budget Compatibility** (25%) - Similar budget ranges
4. **Shared Interests** (20%) - Common travel interests

Compatibility score is calculated as a percentage (0-100%).

## 📱 Responsive Design

The application is fully responsive and optimized for:
- Desktop (1024px+)
- Tablet (768px - 1023px)
- Mobile (320px - 767px)

## 🚀 Deployment

### Backend (Render/Railway)
1. Push code to GitHub
2. Connect repository to Render/Railway
3. Set environment variables
4. Deploy

### Frontend (Vercel/Netlify)
1. Push code to GitHub
2. Connect repository to Vercel/Netlify
3. Set build command: `npm run build`
4. Set publish directory: `build`
5. Deploy

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Built with ❤️ for travelers who want to explore together.
