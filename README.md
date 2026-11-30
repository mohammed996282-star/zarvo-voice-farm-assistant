# 🌱 ZARVO – AI-Powered Voice Assistant for Farmers

**Your Farming Companion. Just Speak, and ZARVO Helps.**

ZARVO is an AI-powered, voice-first farming assistant designed to simplify farm management for Indian farmers. It helps farmers manage crops, track income and expenses, maintain farm records, and interact with an AI farming companion through natural conversation.

Our mission is to make farming technology simpler, smarter, and more accessible through voice and artificial intelligence.

## 🚀 Live Demo

**Live Application:** https://zarvo-ix5n.onrender.com

**YouTube Demo:** https://youtu.be/R7PLEEOB0Dw

## ✨ Key Features

- 🎙️ **Voice Assistant:** Interact with ZARVO using voice commands.
- 🌾 **Crop Management:** Add and manage crop records.
- 📒 **Farm Diary:** Maintain digital records of farming activities.
- 💰 **Income Tracking:** Record and monitor farm income.
- 💸 **Expense Tracking:** Keep track of farming expenses.
- 🤖 **AI Farming Chatbot:** Ask questions and receive friendly AI-powered responses.
- 🔔 **Reminders:** Keep track of important farming activities.
- 🌐 **Language Options:** Supports a multilingual interface.
- 📱 **Mobile-Friendly Design:** Access the application through a mobile or desktop browser.

## 🛠️ Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- Google Gemini API

**Other Tools**
- Docker
- Docker Compose
- Git and GitHub

## 🏗️ Run Locally

### Prerequisites
- Node.js 22 or later
- npm
- Google Gemini API key (for AI chatbot functionality)

### 1. Clone the repository

```bash
git clone https://github.com/mohammed996282-star/zarvo-voice-farm-assistant.git
```

### 2. Enter the project directory

```bash
cd zarvo-voice-farm-assistant
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Keep your actual API key private. Never commit your `.env` file to GitHub.

### 5. Start the application

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

## 🐳 Run with Docker

ZARVO includes Docker configuration for easy setup.

Make sure Docker Desktop is running.

```bash
docker compose up --build
```

Open:

```text
http://localhost:3000
```

The dashboard can start without an API key, but AI chatbot functionality requires a valid Gemini API key.

## 🔐 Security

- API keys are stored in environment variables.
- The `.env` file is excluded from Git.
- The `.env.example` file provides an environment variable template.
- AI requests are handled through the backend server.

## 🎯 Our Vision

We believe every farmer deserves access to simple and useful technology.

ZARVO aims to reduce the complexity of farm management by bringing voice interaction and AI assistance into one accessible platform.

**Less typing. More farming. Smarter decisions.**

## 👨‍💻 Built For

**India Runs on Voice Hackathon**

## 🔮 Future Improvements

- User authentication and secure login/signup.
- Individual farmer accounts and personalized farm profiles.
- Secure cloud-based storage for farm records.
- Additional AI-powered farming features.

**Current Access:** ZARVO currently provides direct access to its farming assistant without requiring user registration. User authentication and individual farmer accounts are planned for future development.

## 📄 License

This project is currently developed as a hackathon prototype. A formal open-source license can be added separately.
