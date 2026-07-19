# Vehicle Workshop App

A full-stack vehicle workshop platform built with an Expo React Native mobile app and a Node.js/Express backend. The system includes real-time bidding, chat, appointment management, admin controls, and customer/mechanic workflows.

## Repository Structure

- `vehicle-workshop-app/` - Expo mobile application for customers, mechanics, and admins.
- `vehicle-workshop-backend/` - Express backend API with Socket.io, PostgreSQL integration, authentication, file uploads, and real-time features.
- `Wrentchup AI assistance/` - AI support files and semantic search assets for project documentation and assistance.

## Key Features

- React Native mobile app using Expo
- Real-time socket communication via Socket.io
- PostgreSQL backend with authentication and role-based access
- Image uploads via Cloudinary and file handling with Multer
- Admin dashboard, customer requests, mechanic bidding, complaint handling, and reviews

## Setup Instructions

### 1. Install prerequisites

- Install Git: https://git-scm.com/downloads
- Install Node.js and npm: https://nodejs.org/
- Install Expo CLI if needed: `npm install -g expo-cli`
- Install PostgreSQL and configure your database

### 2. Create a GitHub repository

If you want to push this project to GitHub, create a new repository under your account.

Example repo name: `vehicle-workshop-app`

### 3. Initialize Git and push

From the root workspace folder (`D:\FYP COMPLETE PROJECT\Fyp app`):

```bash
cd "D:\FYP COMPLETE PROJECT\Fyp app"
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If you use GitHub CLI and have it installed:

```bash
gh auth login
gh repo create <your-username>/<your-repo> --public --source=. --remote=origin --push
```

> Note: Git and GitHub CLI are not available in the current editor terminal, so this README is prepared for manual use.

## Frontend (Expo app)

```bash
cd vehicle-workshop-app
npm install
npm start
```

Then open the app in Expo Go or on an emulator:
- `npm run android`
- `npm run ios`
- `npm run web`

## Backend

```bash
cd vehicle-workshop-backend
npm install
```

Start the backend server:

```bash
npm run dev
# or
npm start
```

## Environment Setup

The backend likely requires environment variables such as database credentials, JWT secret, and Cloudinary details. Create a `.env` file in `vehicle-workshop-backend/` based on the configuration in `config/env.js` and `config/database.js`.

## Notes

- Existing subdirectory READMEs may contain additional details for each module.
- Add `.env` and `node_modules/` directories to `.gitignore` before pushing.

## Recommended GitHub repository name

- `vehicle-workshop-app`
- `workshop-bidding-platform`
- `vehicle-workshop-backend`
