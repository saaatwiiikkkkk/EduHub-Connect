# EduHub Connect - Setup & Run Instructions

This guide provides the necessary requirements and commands to run EduHub Connect on macOS, Linux, and Windows.

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

1.  **Node.js**: Version 20.x or higher is recommended.
    *   [Download Node.js](https://nodejs.org/)
    *   Verify installation: `node -v`
2.  **npm**: Comes bundled with Node.js.
    *   Verify installation: `npm -v`
3.  **Git**: (Optional) To clone the repository.
    *   [Download Git](https://git-scm.com/)

---

## 🚀 Quick Start (All Platforms)

1.  **Install Dependencies**
    Run this command in the project root directory to install all required packages:
    ```bash
    npm install
    ```

2.  **Database Setup**
    Initialize the SQLite database and push the schema:
    ```bash
    npm run db:push
    ```

---

## 🍎 macOS / 🐧 Linux / 🪟 Windows (Git Bash)

If you are on macOS, Linux, or using **Git Bash** on Windows, you can use the standard scripts defined in `package.json`.

### Run in Development Mode
Starts the server and client with hot-reloading.
```bash
npm run dev
```
*Access the app at: `http://localhost:5000`*

### Build for Production
Compiles the TypeScript code and optimizes assets.
```bash
npm run build
```

### Start Production Server
Runs the built application.
```bash
npm start
```

---

## 🪟 Windows (Command Prompt / PowerShell)

The default `npm run dev` script uses a syntax (`NODE_ENV=...`) that is not natively supported by Windows Command Prompt (cmd.exe) or standard PowerShell. Use the commands below instead.

### Run in Development Mode

**Option 1: Using PowerShell**
```powershell
$env:NODE_ENV="development"; npx tsx server/index.ts
```

**Option 2: Using Command Prompt (cmd)**
```cmd
set NODE_ENV=development && npx tsx server/index.ts
```

*Access the app at: `http://localhost:5000`*

### Build for Production
The build script works natively on Windows.
```bash
npm run build
```

### Start Production Server

**Option 1: Using PowerShell**
```powershell
$env:NODE_ENV="production"; node dist/index.cjs
```

**Option 2: Using Command Prompt (cmd)**
```cmd
set NODE_ENV=production && node dist/index.cjs
```

---

## 🛠 Troubleshooting

- **Port 5000 is already in use**:
    - **Mac/Linux**: `kill -9 $(lsof -t -i:5000)`
    - **Windows**: Find the process ID with `netstat -ano | findstr :5000` and kill it with `taskkill /PID <PID> /F`.

- **SQLite Errors**:
    - If you encounter database errors, try deleting the `eduhub.db` file and running `npm run db:push` again to reset the database.
