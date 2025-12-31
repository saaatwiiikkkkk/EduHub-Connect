# EduHub Connect - Project Documentation

EduHub Connect is a comprehensive collaborative educational platform designed to foster learning, coding collaboration, and community building. It combines social networking features with powerful developer tools and gamification to create an engaging environment for students and developers.

## 🛠 Tech Stack

### Frontend
- **Framework**: React (via Vite)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui (Radix UI based)
- **State Management**: TanStack Query (React Query)
- **Routing**: wouter
- **Real-time**: Socket.IO Client

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (via `better-sqlite3`)
- **ORM**: Drizzle ORM
- **Real-time**: Socket.IO Server
- **Validation**: Zod

## 🚀 Key Features

### 1. Authentication & User Management
- **Secure Auth**: Session-based authentication using Passport.js strategy.
- **User Profiles**: Customizable profiles with bio, avatar, location, and social links.
- **Skills Tracking**: Users can add and track their skills with scores.

### 2. Dashboard & Social Feed
- **Stories**: Ephemeral content sharing (images/text) similar to Instagram/Snapchat.
- **Feed**: Post updates, share achievements, and interact with others via likes.
- **Events**: Create and view upcoming community events.
- **Networking**: "Suggested Users" feature to discover and connect with peers.

### 3. CodeHub (Collaborative Coding)
- **Code Editor**: Full-featured code editor with syntax highlighting.
- **Real-time Collaboration**: Multiple users can join a project room and chat in real-time.
- **Whiteboard**: Interactive whiteboard for brainstorming and diagramming.
- **AI Assistant**: Integrated AI chat to help with coding questions and debugging.
- **Project Management**:
    - Create public/private projects.
    - Fork existing projects.
    - Download projects as ZIP files.
    - Track project updates and contributors.

### 4. Community (Guilds)
- **Guild Management**: Create and customize communities (Guilds).
- **Real-time Chat**: Dedicated chat rooms for each guild.
- **Announcements**: Hosts can post pinned announcements.
- **Polls**: Create and vote on guild polls with expiration dates.
- **Events**: Schedule and manage guild-specific events.
- **Membership**: Join/Leave guilds, with role-based permissions (Host/Co-host/Member).

### 5. Gamification
- **Leaderboard**: Global ranking based on user points.
- **Points System**: Earn points for activities (coding, posting, etc.).
- **Badges**: Earn badges for achievements (displayed on profile).

## 🗄 Database Schema

The project uses a relational SQLite database managed by Drizzle ORM. Key tables include:

- **Users**: Stores user credentials, profile info, points, and badges.
- **Projects**: Stores code projects, visibility settings, and fork relationships.
- **Guilds**: Stores community data, share codes, and settings.
- **GuildMessages**: Stores chat history for guilds.
- **GuildPolls/Votes**: Stores polls and user votes.
- **Posts/Comments**: Stores social feed content.
- **Stories**: Stores ephemeral user stories.
- **Skills**: Stores user skill proficiency.

## 🔌 API Overview

### Authentication
- `POST /api/register`: Create a new account.
- `POST /api/login`: Authenticate user.
- `POST /api/logout`: End session.
- `GET /api/user`: Get current session user.

### Projects
- `GET /api/projects/public`: List public projects.
- `POST /api/projects`: Create a new project.
- `GET /api/projects/:id`: Get project details.
- `POST /api/projects/:id/fork`: Fork a project.

### Guilds
- `GET /api/guilds`: List public guilds.
- `POST /api/guilds`: Create a new guild.
- `GET /api/guilds/:id/messages`: Get guild chat history.
- `POST /api/guilds/:id/polls`: Create a poll.
- `POST /api/guilds/:id/polls/:pollId/vote`: Vote on a poll.

### Social
- `GET /api/posts`: Get social feed.
- `POST /api/posts`: Create a post.
- `GET /api/stories`: Get active stories.

## 💻 Setup & Installation

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Database Setup**:
    Push the schema to the SQLite database:
    ```bash
    npm run db:push
    ```

3.  **Run Development Server**:
    Start both client and server in development mode:
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:5000`.

4.  **Build for Production**:
    ```bash
    npm run build
    ```
    Then start the production server:
    ```bash
    npm start
    ```

## 🤝 Contribution
- **Fork** the repository.
- **Clone** your fork.
- **Create a branch** for your feature.
- **Commit** your changes.
- **Push** to your branch and submit a **Pull Request**.
