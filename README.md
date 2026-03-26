# 🎰 Gamification Roulette API

Backend service for managing gamification roulette points and rewards.
Users can perform actions to gain points and redeem rewards without leaderboard ranking.

---

## 📖 Description

This API provides a **roulette-style gamification system**:

* Unique users identified by **email** or **phone**
* JWT-based authentication
* Submit actions to gain points
* Redeem points for rewards (physical or digital e-wallet)
* No leaderboard functionality

---

## 🚀 Features

* 🔐 User login using JWT
* 🆔 Unique user identification (email / phone)
* 💎 Submit actions to gain points
* 🎁 Point redemption for physical/digital rewards
* 📝 Activity logging
* ⚡ Caching recent points/actions with Redis

---

## 🛠️ Tech Stack

* **NestJS** – backend framework
* **PostgreSQL** – relational data (users, points, rewards)
* **MongoDB** – logs & activity history
* **Redis** – caching points/actions
* **Swagger** – API documentation

---

## ⚙️ Installation

```bash id="g2p4xq"
git clone <your-repo-url>
cd gamification-roulette-api
npm install
```

---

## ▶️ Running the App

```bash id="d8m1wq"
# development
npm run start:dev

# production
npm run build
npm run start:prod
```

---

## 🔑 Environment Variables Example

```env id="f5n2kq"
# GENERAL
APP_PORT=4000
APP_ENV=development
APP_VERSION=0.1
APP_NAME=Gamification Roulette API

# DATABASE - PostgreSQL
DB_HOST=
DB_PORT=
DB_USER=
DB_PASS=
DB_NAME=

# DATABASE - MongoDB
DB_LOGS_URI=mongodb://127.0.0.1:27017/gamification_roulette_logs

# REDIS
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=YOUR_SECRET_KEY
JWT_EXPIRATION=604800
```

---

## 🔄 Main Responsibilities

1. **User Management**

   * Register / Login via email or phone
   * JWT token generation and validation

2. **Points System**

   * Submit unique actions for points
   * Validate uniqueness to prevent duplicate submissions

3. **Reward System**

   * Exchange points for physical or digital rewards
   * Track reward redemption history

4. **Caching**

   * Cache recent points/actions in Redis for performance

---

## 🔄 Typical Workflow

```text id="k1p9zr"
User registers/login (JWT)
        ↓
User submits action → gain points
        ↓
Points stored in PostgreSQL, logs in MongoDB
        ↓
User redeems points → reward processed
        ↓
Return response to user
```

---

## 📂 Project Structure

```text id="v7k1pd"
src/
├── modules/
│   ├── auth/
│   ├── user/
│   ├── points/
│   ├── rewards/
│   ├── logs/
├── common/
├── config/
└── main.ts
```

---

## 📄 API Documentation

Swagger available at:

```text
http://localhost:<APP_PORT>/api-docs
```

---

## ⚠️ Notes

* Unique identification of users prevents duplicate point submission
* Redis caching improves performance for frequently submitted actions
* JWT expiration and refresh logic should be handled on client side

---

## 📄 License

MIT License
