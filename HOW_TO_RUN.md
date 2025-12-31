# How to Run EduHub Connect

This guide provides step-by-step instructions on how to set up and run the EduHub Connect project locally.

## Prerequisites

- **Node.js**: Ensure you have Node.js installed (version 18 or higher is recommended).
- **npm**: Node Package Manager (usually comes with Node.js).

## 1. Installation

First, clone the repository (if you haven't already) and navigate to the project directory. Then, install the dependencies:

```bash
npm install
```

## 2. Database Setup

This project uses SQLite with Drizzle ORM. You need to push the schema to the database before running the application.

```bash
npm run db:push
```

This command will create the SQLite database file and apply the necessary tables defined in the schema.

## 3. Running in Development Mode

To start the application in development mode (with hot-reloading):

```bash
npm run dev
```

The application should now be running at `http://localhost:5000` (or the port specified in your terminal).

## 4. Building for Production

To build the application for production:

```bash
npm run build
```

This will compile the TypeScript code and bundle the frontend assets.

## 5. Running in Production Mode

After building, you can start the production server:

```bash
npm start
```

## Troubleshooting

- **Port in use**: If you see an error like `EADDRINUSE`, it means port 5000 is already occupied. You can kill the process using the port or change the port in the configuration.
  - To kill the process on port 5000 (macOS/Linux):
    ```bash
    lsof -i :5000 | grep LISTEN | awk '{print $2}' | xargs kill -9
    ```
- **Database errors**: If you encounter database issues, try running `npm run db:push` again to ensure your schema is up to date.
