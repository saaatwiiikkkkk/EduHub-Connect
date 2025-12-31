import type { Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import OpenAI from "openai";
import fs from "fs";
import path from "path";
import { storage } from "./storage";
import { setupAuth, hashPassword, comparePasswords } from "./auth";
import { 
  insertPostSchema, 
  insertProjectSchema, 
  insertSkillSchema, 
  insertStorySchema,
  insertCommentSchema,
  insertMessageSchema,
  insertResourceSchema,
  insertEventSchema,
  insertGuildSchema,
  insertGuildAnnouncementSchema,
  insertGuildMessageSchema,
  insertGuildResourceSchema,
  insertGuildEventSchema,
  insertGuildPollSchema,
  insertGuildPollVoteSchema
} from "@shared/schema";
import multer from "multer";
import express from "express";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// Configure multer for file uploads
const storageConfig = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storageConfig });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  setupAuth(app);

  // Serve uploaded files
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Track active users in projects: socketId -> { userId, username, projectId }
  const projectSockets = new Map<string, { userId: string, username: string, projectId: string }>();
  // Store drawing history for each project
  const projectDrawings = new Map<string, any[]>();

  io.on("connection", (socket) => {
    console.log("New client connected", socket.id);

    socket.on("join_chat", (userId) => {
      socket.join(userId);
      console.log(`User ${userId} joined their personal room`);
    });

    socket.on("join_guild", (guildId) => {
      socket.join(`guild_${guildId}`);
      console.log(`Socket ${socket.id} joined guild ${guildId}`);
    });

    socket.on("leave_guild", (guildId) => {
      socket.leave(`guild_${guildId}`);
      console.log(`Socket ${socket.id} left guild ${guildId}`);
    });

    socket.on("guild_typing", ({ guildId, username, isTyping }) => {
      socket.to(`guild_${guildId}`).emit("guild_typing", { username, isTyping });
    });

    socket.on("join_project", (data) => {
      if (!data || !data.user || !data.projectId) {
        console.error("Invalid join_project data:", data);
        return;
      }
      const { projectId, user } = data;
      socket.join(`project_${projectId}`);
      
      // Store socket info
      projectSockets.set(socket.id, { 
        userId: user.id, 
        username: user.username, 
        projectId 
      });

      // Broadcast updated user list to the project room
      const roomSockets = Array.from(projectSockets.values()).filter(s => s.projectId === projectId);
      const activeUsers = Array.from(new Set(roomSockets.map(s => JSON.stringify({ id: s.userId, username: s.username })))).map(s => JSON.parse(s));
      
      io.to(`project_${projectId}`).emit("project_users_update", activeUsers);
      console.log(`User ${user.username} joined project ${projectId}`);
    });

    // Whiteboard events
    socket.on("draw", (data) => {
      const { projectId } = data;
      if (!projectDrawings.has(projectId)) {
        projectDrawings.set(projectId, []);
      }
      projectDrawings.get(projectId)?.push(data);
      socket.to(`project_${projectId}`).emit("draw", data);
    });

    socket.on("clear_board", ({ projectId }) => {
      projectDrawings.set(projectId, []);
      socket.to(`project_${projectId}`).emit("clear_board");
    });

    socket.on("request_board_state", ({ projectId }) => {
      const history = projectDrawings.get(projectId) || [];
      socket.emit("board_state", history);
    });

    socket.on("code_change", (data) => {
      const { projectId, code } = data;
      // Broadcast to everyone in the project room EXCEPT the sender
      socket.to(`project_${projectId}`).emit("code_update", code);
    });

    socket.on("send_project_message", (data) => {
      const { projectId, message, user } = data;
      io.to(`project_${projectId}`).emit("new_project_message", {
        id: Date.now().toString(),
        text: message,
        sender: user,
        timestamp: new Date()
      });
    });

    socket.on("send_message", async (data) => {
      try {
        const { senderId, receiverId, content, attachments } = data;
        const message = await storage.createMessage(senderId, { receiverId, content, attachments });
        
        // Emit to receiver
        io.to(receiverId).emit("new_message", message);
        // Emit back to sender (for confirmation/optimistic UI)
        io.to(senderId).emit("message_sent", message);
      } catch (error) {
        console.error("Error sending message:", error);
      }
    });

    socket.on("disconnect", () => {
      const socketData = projectSockets.get(socket.id);
      if (socketData) {
        const { projectId } = socketData;
        projectSockets.delete(socket.id);
        
        // Broadcast updated user list
        const roomSockets = Array.from(projectSockets.values()).filter(s => s.projectId === projectId);
        const activeUsers = Array.from(new Set(roomSockets.map(s => JSON.stringify({ id: s.userId, username: s.username })))).map(s => JSON.parse(s));
        
        io.to(`project_${projectId}`).emit("project_users_update", activeUsers);
      }
      console.log("Client disconnected", socket.id);
    });
  });

  // Configure upload storage
  const uploadDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
  }

  const uploadStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  });

  const upload = multer({ storage: uploadStorage });

  // Serve uploaded files
  app.use("/uploads", express.static(uploadDir));

  // Upload route
  app.post("/api/upload", upload.array("images", 10), (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (!req.files || (Array.isArray(req.files) && req.files.length === 0)) {
      return res.status(400).send("No files uploaded");
    }
    
    const files = req.files as Express.Multer.File[];
    const imageUrls = files.map(file => `/uploads/${file.filename}`);
    
    res.json({ urls: imageUrls });
  });

  // Download route
  app.get("/api/download", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const fileUrl = req.query.url as string;
    const fileName = req.query.name as string;
    
    if (!fileUrl) return res.status(400).send("Missing file URL");
    
    // Extract filename from URL (e.g., /uploads/123-abc.jpg -> 123-abc.jpg)
    const filename = path.basename(fileUrl);
    const filepath = path.join(uploadDir, filename);
    
    // Verify file exists and is within upload directory
    if (!fs.existsSync(filepath) || !filepath.startsWith(uploadDir)) {
      return res.status(404).send("File not found");
    }
    
    res.download(filepath, fileName || filename);
  });

  // User
  app.patch("/api/user", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Only allow updating specific fields
    const { avatar, bio, name, location, instagram, linkedin, github } = req.body;
    const updates: any = {};
    if (avatar !== undefined) updates.avatar = avatar;
    if (bio !== undefined) updates.bio = bio;
    if (name !== undefined) updates.name = name;
    if (location !== undefined) updates.location = location;
    if (instagram !== undefined) updates.instagram = instagram;
    if (linkedin !== undefined) updates.linkedin = linkedin;
    if (github !== undefined) updates.github = github;

    const user = await storage.updateUser((req.user as any).id, updates);
    res.json(user);
  });

  app.patch("/api/user/username", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { username } = req.body;
    if (!username || typeof username !== "string" || username.length < 3) {
      return res.status(400).send("Invalid username");
    }

    const existing = await storage.getUserByUsername(username);
    if (existing) {
      return res.status(400).send("oops it was taken try another");
    }

    const user = await storage.updateUser((req.user as any).id, { username });
    res.json(user);
  });

  app.patch("/api/user/password", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).send("Missing fields");
    }

    const user = await storage.getUser((req.user as any).id);
    if (!user || !(await comparePasswords(currentPassword, user.password))) {
      return res.status(400).send("Incorrect current password");
    }

    const hashedPassword = await hashPassword(newPassword);
    await storage.updateUser(user.id, { password: hashedPassword });
    res.sendStatus(200);
  });

  app.delete("/api/user", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteUser((req.user as any).id);
    req.logout((err) => {
      if (err) return res.status(500).send("Logout failed");
      res.sendStatus(200);
    });
  });

  // Stories
  app.get("/api/stories", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const stories = await storage.getActiveStories((req.user as any).id);
    res.json(stories);
  });

  app.post("/api/stories", upload.single("image"), async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const content = req.body.content;
    const mediaUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const type = req.file ? "image" : "text";

    const storyData = {
      content,
      mediaUrl,
      type,
    };

    try {
        const story = await storage.createStory((req.user as any).id, storyData);
        await storage.addPoints((req.user as any).id, 5); // 5 points for a story
        res.status(201).json(story);
    } catch (e) {
        console.error(e);
        res.status(400).json({ error: "Invalid story data" });
    }
  });

  app.delete("/api/stories/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify ownership
    const stories = await storage.getActiveStories((req.user as any).id);
    const story = stories.find(s => s.id === req.params.id);
    
    if (!story) return res.status(404).send("Story not found");
    if (story.userId !== (req.user as any).id) return res.sendStatus(403);

    await storage.deleteStory(req.params.id);
    res.sendStatus(200);
  });

  // Posts
  app.get("/api/posts", async (req, res) => {
    if (req.isAuthenticated()) {
      const posts = await storage.getFollowingPosts((req.user as any).id);
      res.json(posts);
    } else {
      res.json([]);
    }
  });

  app.post("/api/posts", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertPostSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);
    
    const post = await storage.createPost((req.user as any).id, parsed.data);
    await storage.addPoints((req.user as any).id, 10); // 10 points for a post
    res.status(201).json(post);
  });

  app.patch("/api/posts/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify ownership
    const posts = await storage.getPosts();
    const post = posts.find(p => p.id === req.params.id);
    
    if (!post) return res.status(404).send("Post not found");
    if (post.userId !== (req.user as any).id) return res.sendStatus(403);

    const { content, image } = req.body;
    const updates: any = {};
    if (content !== undefined) updates.content = content;
    if (image !== undefined) updates.image = image;

    const updatedPost = await storage.updatePost(req.params.id, updates);
    res.json(updatedPost);
  });

  app.delete("/api/posts/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deletePost(req.params.id);
    res.sendStatus(200);
  });

  // Reactions
  app.get("/api/posts/:postId/reactions", async (req, res) => {
    const reactions = await storage.getReactions(req.params.postId);
    res.json(reactions);
  });

  app.post("/api/posts/:postId/reactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { type } = req.body;
    if (!type) return res.status(400).send("Type is required");
    
    await storage.addReaction((req.user as any).id, req.params.postId, type);
    res.sendStatus(200);
  });

  app.delete("/api/posts/:postId/reactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.removeReaction((req.user as any).id, req.params.postId);
    res.sendStatus(200);
  });

  // Comments
  app.get("/api/posts/:postId/comments", async (req, res) => {
    const comments = await storage.getComments(req.params.postId);
    res.json(comments);
  });

  app.post("/api/posts/:postId/comments", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertCommentSchema.safeParse({ ...req.body, postId: req.params.postId });
    if (!parsed.success) return res.status(400).json(parsed.error);

    const comment = await storage.createComment((req.user as any).id, parsed.data);
    await storage.addPoints((req.user as any).id, 2); // 2 points for a comment
    res.status(201).json(comment);
  });

  // Projects
  app.get("/api/projects", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const projects = await storage.getProjects((req.user as any).id);
    res.json(projects);
  });

  app.get("/api/users/:id/projects", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const projects = await storage.getProjects(req.params.id);
    res.json(projects);
  });

  app.get("/api/projects/public", async (req, res) => {
    const projects = await storage.getPublicProjects();
    res.json(projects);
  });

  app.get("/api/projects/all", async (req, res) => {
    const projects = await storage.getAllProjects();
    res.json(projects);
  });

  app.get("/api/projects/search", async (req, res) => {
    const query = req.query.q as string;
    if (!query) return res.json([]);
    const projects = await storage.searchProjects(query);
    res.json(projects);
  });

  app.post("/api/projects", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertProjectSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const project = await storage.createProject((req.user as any).id, parsed.data);
    await storage.addPoints((req.user as any).id, 20); // 20 points for a project
    res.status(201).json(project);
  });

  app.delete("/api/projects/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    console.log(`Deleting project with ID: ${req.params.id}`);
    await storage.deleteProject(req.params.id);
    res.sendStatus(200);
  });

  app.post("/api/projects/:id/fork", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const project = await storage.forkProject((req.user as any).id, req.params.id);
      res.status(201).json(project);
    } catch (e) {
      res.status(404).send("Project not found");
    }
  });

  app.get("/api/projects/collaborated", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const projects = await storage.getCollaboratedProjects((req.user as any).id);
    res.json(projects);
  });

  app.get("/api/projects/invitations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const projects = await storage.getProjectInvitations((req.user as any).id);
    res.json(projects);
  });

  app.patch("/api/projects/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Check permission
    let hasPermission = false;
    const ownedProjects = await storage.getProjects((req.user as any).id);
    if (ownedProjects.find(p => p.id === req.params.id)) {
      hasPermission = true;
    } else {
      const collaborators = await storage.getProjectCollaborators(req.params.id);
      if (collaborators.some(c => c.user.id === (req.user as any).id && c.status === 'accepted')) {
        hasPermission = true;
      }
    }

    if (!hasPermission) return res.sendStatus(403);

    const updated = await storage.updateProject(req.params.id, req.body, (req.user as any).id);
    res.json(updated);
  });

  app.post("/api/projects/:id/collaborators", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const project = await storage.getProject(req.params.id);
    if (!project) return res.sendStatus(404);
    
    // Only owner can invite
    if (project.userId !== (req.user as any).id) {
      return res.sendStatus(403);
    }

    const { userId } = req.body;
    await storage.inviteCollaborator(req.params.id, userId);
    res.sendStatus(200);
  });

  app.delete("/api/projects/:id/collaborators/:userId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const project = await storage.getProject(req.params.id);
    if (!project) return res.sendStatus(404);
    
    // Only owner can remove collaborators
    if (project.userId !== (req.user as any).id) {
      return res.sendStatus(403);
    }

    await storage.removeCollaborator(req.params.id, req.params.userId);
    res.sendStatus(200);
  });

  app.get("/api/projects/:id/collaborators", async (req, res) => {
    const collaborators = await storage.getProjectCollaborators(req.params.id);
    res.json(collaborators);
  });

  app.post("/api/projects/:id/collaborators/respond", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status } = req.body;
    await storage.respondToCollaboration(req.params.id, (req.user as any).id, status);
    res.sendStatus(200);
  });

  // Clone Requests
  app.post("/api/projects/:id/clone-request", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const project = await storage.getProject(req.params.id);
    if (!project) return res.sendStatus(404);
    
    await storage.createCloneRequest((req.user as any).id, req.params.id, project.userId);
    res.sendStatus(200);
  });

  app.post("/api/clone-requests/:id/respond", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status } = req.body;
    await storage.respondToCloneRequest(req.params.id, status);
    res.sendStatus(200);
  });

  app.get("/api/projects/:id/clone-request", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const request = await storage.getCloneRequest((req.user as any).id, req.params.id);
    res.json(request || null);
  });

  app.get("/api/user/clone-requests/sent", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const requests = await storage.getSentCloneRequests((req.user as any).id);
    res.json(requests);
  });

  // Skills
  app.get("/api/skills", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const skills = await storage.getSkills((req.user as any).id);
    res.json(skills);
  });

  app.post("/api/skills", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertSkillSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const skill = await storage.createSkill((req.user as any).id, parsed.data);
    res.status(201).json(skill);
  });

  app.delete("/api/skills/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteSkill(req.params.id);
    res.sendStatus(200);
  });

  // Resources
  app.get("/api/resources", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const resources = await storage.getResources();
    res.json(resources);
  });

  app.post("/api/resources", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertResourceSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const resource = await storage.createResource((req.user as any).id, parsed.data);
    res.status(201).json(resource);
  });

  app.delete("/api/resources/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteResource(req.params.id);
    res.sendStatus(200);
  });

  // Events
  app.get("/api/events", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const events = await storage.getEvents();
    res.json(events);
  });

  app.post("/api/events", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const body = { ...req.body };
    if (typeof body.date === 'string') {
      body.date = new Date(body.date);
    }

    const parsed = insertEventSchema.safeParse(body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const event = await storage.createEvent((req.user as any).id, parsed.data);
    res.status(201).json(event);
  });

  app.delete("/api/events/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteEvent(req.params.id);
    res.sendStatus(200);
  });

  // Messages
  app.get("/api/messages/:userId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const messages = await storage.getMessages((req.user as any).id, req.params.userId);
    res.json(messages);
  });

  app.post("/api/messages/read/:userId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.markMessagesAsRead(req.params.userId, (req.user as any).id);
    res.sendStatus(200);
  });

  app.get("/api/messages/unread/count", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const count = await storage.getUnreadMessageCount((req.user as any).id);
    res.json({ count });
  });

  // Guilds
  app.get("/api/guilds", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guilds = await storage.getAllGuilds();
    res.json(guilds);
  });

  app.get("/api/user/guilds", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guilds = await storage.getUserGuilds((req.user as any).id);
    res.json(guilds);
  });

  app.post("/api/guilds", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertGuildSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const guild = await storage.createGuild((req.user as any).id, parsed.data);
    res.status(201).json(guild);
  });

  app.get("/api/guilds/search", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const code = req.query.code as string;
    if (!code) return res.status(400).send("Missing code");
    
    const guild = await storage.getGuildByShareCode(code);
    if (!guild) return res.status(404).send("Guild not found");
    
    res.json(guild);
  });

  app.get("/api/guilds/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);
    res.json(guild);
  });

  app.post("/api/guilds/:id/join", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);

    const status = guild.isPrivate ? 'pending' : 'active';
    await storage.joinGuild(req.params.id, (req.user as any).id, 'member', status);
    res.json({ status });
  });

  app.delete("/api/guilds/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);
    
    if (guild.hostId !== (req.user as any).id) return res.sendStatus(403);
    
    await storage.deleteGuild(req.params.id);
    res.sendStatus(200);
  });

  app.get("/api/guilds/:id/requests", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);
    
    if (guild.hostId !== (req.user as any).id) return res.sendStatus(403);
    
    const requests = await storage.getGuildJoinRequests(req.params.id);
    res.json(requests);
  });

  app.post("/api/guilds/:id/requests/:userId/respond", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status } = req.body; // 'accepted' or 'rejected'
    
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);
    
    if (guild.hostId !== (req.user as any).id) return res.sendStatus(403);

    if (status === 'accepted') {
      await storage.updateGuildMemberStatus(req.params.id, req.params.userId, 'active');
    } else {
      await storage.leaveGuild(req.params.id, req.params.userId);
    }
    res.sendStatus(200);
  });

  app.post("/api/guilds/:id/leave", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.leaveGuild(req.params.id, (req.user as any).id);
    res.sendStatus(200);
  });

  app.get("/api/guilds/:id/members", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const members = await storage.getGuildMembers(req.params.id);
    res.json(members);
  });

  app.patch("/api/guilds/:id/members/:userId/role", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { role } = req.body;
    
    // Verify requester is host
    const guild = await storage.getGuild(req.params.id);
    if (!guild || guild.hostId !== (req.user as any).id) return res.sendStatus(403);

    await storage.updateGuildMemberRole(req.params.id, req.params.userId, role);
    res.sendStatus(200);
  });

  app.delete("/api/guilds/:id/members/:userId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify requester is host
    const guild = await storage.getGuild(req.params.id);
    if (!guild || guild.hostId !== (req.user as any).id) return res.sendStatus(403);

    // Prevent host from kicking themselves (though UI should prevent this)
    if (req.params.userId === (req.user as any).id) return res.status(400).send("Cannot kick yourself");

    await storage.removeGuildMember(req.params.id, req.params.userId);
    res.sendStatus(200);
  });

  app.patch("/api/guilds/:id/settings", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { isChatEnabled } = req.body;
    
    // Verify requester is host
    const guild = await storage.getGuild(req.params.id);
    if (!guild || guild.hostId !== (req.user as any).id) return res.sendStatus(403);

    await storage.updateGuildSettings(req.params.id, isChatEnabled);
    res.sendStatus(200);
  });

  app.get("/api/guilds/:id/announcements", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const announcements = await storage.getGuildAnnouncements(req.params.id);
    res.json(announcements);
  });

  app.post("/api/guilds/:id/announcements", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify requester is host or co-host
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
      return res.sendStatus(403);
    }

    const parsed = insertGuildAnnouncementSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const announcement = await storage.createGuildAnnouncement(req.params.id, (req.user as any).id, parsed.data);
    res.status(201).json(announcement);
  });

  app.delete("/api/guilds/:id/announcements/:announcementId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    // Verify requester is host or co-host
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
      return res.sendStatus(403);
    }

    await storage.deleteGuildAnnouncement(req.params.announcementId);
    res.sendStatus(200);
  });

  app.patch("/api/guilds/:id/announcements/:announcementId/pin", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    // Verify requester is host or co-host
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
      return res.sendStatus(403);
    }

    const { isPinned } = req.body;
    await storage.updateGuildAnnouncementPin(req.params.announcementId, isPinned);
    res.sendStatus(200);
  });

  app.get("/api/guilds/:id/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const messages = await storage.getGuildMessages(req.params.id);
    res.json(messages);
  });

  app.post("/api/guilds/:id/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const guild = await storage.getGuild(req.params.id);
    if (!guild) return res.sendStatus(404);

    // Check if chat is enabled or user is host/co-host
    if (!guild.isChatEnabled) {
      const members = await storage.getGuildMembers(req.params.id);
      const member = members.find(m => m.userId === (req.user as any).id);
      if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
        return res.status(403).send("Chat is disabled for this guild");
      }
    }

    const parsed = insertGuildMessageSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const message = await storage.createGuildMessage(req.params.id, (req.user as any).id, parsed.data);
    
    io.to(`guild_${req.params.id}`).emit("guild_message", {
      ...message,
      sender: req.user,
      reactions: []
    });

    res.status(201).json(message);
  });

  app.patch("/api/guilds/:id/messages/:messageId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const { content } = req.body;
    if (!content) return res.sendStatus(400);

    const messages = await storage.getGuildMessages(req.params.id);
    const message = messages.find(m => m.id === req.params.messageId);
    if (!message) return res.sendStatus(404);

    if (message.senderId !== (req.user as any).id) {
      return res.sendStatus(403);
    }

    await storage.updateGuildMessage(req.params.messageId, content);
    
    io.to(`guild_${req.params.id}`).emit("guild_message_update", {
      id: req.params.messageId,
      content,
      updatedAt: new Date()
    });

    res.sendStatus(200);
  });

  app.delete("/api/guilds/:id/messages/:messageId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify user is host/co-host or message sender
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    const messages = await storage.getGuildMessages(req.params.id);
    const message = messages.find(m => m.id === req.params.messageId);

    if (!message) return res.sendStatus(404);

    const isSender = message.senderId === (req.user as any).id;
    const canManage = member?.role === 'host' || member?.role === 'co-host';

    if (!isSender && !canManage) {
      return res.sendStatus(403);
    }

    if (message.attachmentUrl) {
      const filePath = path.join(process.cwd(), message.attachmentUrl.substring(1));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await storage.deleteGuildMessage(req.params.messageId);
    
    io.to(`guild_${req.params.id}`).emit("guild_message_delete", req.params.messageId);

    res.sendStatus(200);
  });

  app.delete("/api/guilds/:id/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    // Verify user is host/co-host
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    
    if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
      return res.sendStatus(403);
    }

    const messages = await storage.getGuildMessages(req.params.id);
    for (const msg of messages) {
      if (msg.attachmentUrl) {
        const filePath = path.join(process.cwd(), msg.attachmentUrl.substring(1));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    await storage.clearGuildMessages(req.params.id);
    res.sendStatus(200);
  });

  // Guild Resources
  app.get("/api/guilds/:id/resources", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const resources = await storage.getGuildResources(req.params.id);
    res.json(resources);
  });

  app.post("/api/guilds/:id/resources", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const parsed = insertGuildResourceSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const resource = await storage.createGuildResource(req.params.id, (req.user as any).id, parsed.data);
    res.status(201).json(resource);
  });

  app.delete("/api/guilds/:id/resources/:resourceId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteGuildResource(req.params.resourceId);
    res.sendStatus(200);
  });

  // Guild Events
  app.get("/api/guilds/:id/events", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const events = await storage.getGuildEvents(req.params.id);
    res.json(events);
  });

  app.post("/api/guilds/:id/events", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const parsed = insertGuildEventSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const event = await storage.createGuildEvent(req.params.id, (req.user as any).id, parsed.data);
    res.status(201).json(event);
  });

  app.delete("/api/guilds/:id/events/:eventId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteGuildEvent(req.params.eventId);
    res.sendStatus(200);
  });

  // Guild Polls
  app.get("/api/guilds/:id/polls", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const polls = await storage.getGuildPolls(req.params.id);
    res.json(polls);
  });

  app.post("/api/guilds/:id/polls", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const parsed = insertGuildPollSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    const poll = await storage.createGuildPoll(req.params.id, (req.user as any).id, parsed.data);
    res.status(201).json(poll);
  });

  app.post("/api/guilds/:id/polls/:pollId/vote", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const parsed = insertGuildPollVoteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error);

    try {
      await storage.voteGuildPoll(req.params.pollId, (req.user as any).id, parsed.data.optionIndex);
      res.status(201).json({ success: true });
    } catch (error: any) {
      res.status(400).send(error.message);
    }
  });

  app.delete("/api/guilds/:id/polls/:pollId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Verify requester is host or co-host or creator
    const members = await storage.getGuildMembers(req.params.id);
    const member = members.find(m => m.userId === (req.user as any).id);
    
    // We need to fetch the poll to check the creator
    // For now, let's allow host/co-host to delete any poll
    if (!member || (member.role !== 'host' && member.role !== 'co-host')) {
      return res.sendStatus(403);
    }

    await storage.deleteGuildPoll(req.params.pollId);
    res.sendStatus(200);
  });

  // Guild Message Reactions
  app.get("/api/guilds/:id/messages/:messageId/reactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const reactions = await storage.getGuildMessageReactions(req.params.messageId);
    res.json(reactions);
  });

  app.post("/api/guilds/:id/messages/:messageId/reactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { emoji } = req.body;
    if (!emoji) return res.status(400).send("Emoji is required");
    
    await storage.addGuildMessageReaction(req.params.messageId, (req.user as any).id, emoji);
    
    io.to(`guild_${req.params.id}`).emit("guild_reaction_add", {
      messageId: req.params.messageId,
      userId: (req.user as any).id,
      emoji
    });

    res.sendStatus(201);
  });

  app.delete("/api/guilds/:id/messages/:messageId/reactions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { emoji } = req.body;
    if (!emoji) return res.status(400).send("Emoji is required");

    await storage.removeGuildMessageReaction(req.params.messageId, (req.user as any).id, emoji);
    res.sendStatus(200);
  });

  // Leaderboard
  app.get("/api/leaderboard", async (req, res) => {
    const leaderboard = await storage.getLeaderboard();
    res.json(leaderboard);
  });

  // Social
  app.get("/api/users/suggested", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const users = await storage.getSuggestedUsers((req.user as any).id);
    res.json(users);
  });

  app.get("/api/users/search", async (req, res) => {
    const query = req.query.q as string;
    if (!query) return res.json([]);
    const users = await storage.searchUsers(query);
    res.json(users);
  });

  app.get("/api/users/:id", async (req, res) => {
    const user = await storage.getUser(req.params.id);
    if (!user) return res.sendStatus(404);
    res.json(user);
  });

  app.post("/api/users/:id/follow", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.followUser((req.user as any).id, req.params.id);
    res.sendStatus(200);
  });

  app.post("/api/users/:id/unfollow", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.unfollowUser((req.user as any).id, req.params.id);
    res.sendStatus(200);
  });

  app.get("/api/users/:id/followers", async (req, res) => {
    const followers = await storage.getFollowers(req.params.id);
    res.json(followers);
  });

  app.get("/api/users/:id/following", async (req, res) => {
    const following = await storage.getFollowing(req.params.id);
    res.json(following);
  });

  // Notifications
  app.get("/api/notifications", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const notifications = await storage.getNotifications((req.user as any).id);
    res.json(notifications);
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.markNotificationAsRead(req.params.id);
    res.sendStatus(200);
  });

  app.delete("/api/notifications/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteNotification(req.params.id);
    res.sendStatus(200);
  });

  app.delete("/api/notifications", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.clearNotifications((req.user as any).id);
    res.sendStatus(200);
  });

  app.patch("/api/messages/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const message = await storage.getMessage(req.params.id);
    if (!message) return res.status(404).send("Message not found");
    if (message.senderId !== (req.user as any).id) return res.sendStatus(403);

    const updatedMessage = await storage.updateMessage(req.params.id, req.body.content);
    
    // Emit update event
    io.to(message.receiverId).emit("message_updated", updatedMessage);
    io.to(message.senderId).emit("message_updated", updatedMessage);
    
    res.json(updatedMessage);
  });

  app.delete("/api/messages/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const message = await storage.getMessage(req.params.id);
    if (!message) return res.status(404).send("Message not found");
    if (message.senderId !== (req.user as any).id) return res.sendStatus(403);

    await storage.deleteMessage(req.params.id);
    
    // Emit delete event
    io.to(message.receiverId).emit("message_deleted", req.params.id);
    io.to(message.senderId).emit("message_deleted", req.params.id);
    
    res.sendStatus(200);
  });

  app.post("/api/run-code", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const { code, language } = req.body;
    
    if (!code) {
      return res.status(400).json({ error: "No code provided" });
    }

    if (language === "python") {
      const tempFile = path.join(process.cwd(), `temp_${Date.now()}_${Math.random().toString(36).substring(7)}.py`);
      
      try {
        await fs.promises.writeFile(tempFile, code);
        // Set a timeout to prevent infinite loops
        const { stdout, stderr } = await execAsync(`python3 ${tempFile}`, { timeout: 5000 });
        
        // Cleanup
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
        
        // Combine stdout and stderr
        const output = (stdout || "") + (stderr || "");
        return res.json({ output: output || "No output" });
      } catch (error: any) {
        // Cleanup in case of error
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
        return res.json({ output: error.stderr || error.message });
      }
    } else if (language === "javascript" || language === "typescript") {
      const ext = language === "typescript" ? "ts" : "js";
      const tempFile = path.join(process.cwd(), `temp_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`);
      
      try {
        await fs.promises.writeFile(tempFile, code);
        
        // Use tsx for typescript, node for javascript
        const cmd = language === "typescript" ? `npx tsx ${tempFile}` : `node ${tempFile}`;
        
        const { stdout, stderr } = await execAsync(cmd, { timeout: 5000 });
        
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
        
        const output = (stdout || "") + (stderr || "");
        return res.json({ output: output || "No output" });
      } catch (error: any) {
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
        return res.json({ output: error.stderr || error.message });
      }
    } else {
      return res.status(400).json({ error: "Language not supported for server-side execution" });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const { message, context } = req.body;
    
    try {
      // Check if API key is configured
      if (!process.env.OPENAI_API_KEY) {
        // Fallback to mock responses
        let responseText = "I'm a simulated AI assistant. I can help you with your code! (Configure OPENAI_API_KEY for real AI)";
        
        if (message.toLowerCase().includes("hello") || message.toLowerCase().includes("hi")) {
          responseText = "Hello! How can I assist you with your coding project today?";
        } else if (message.toLowerCase().includes("bug") || message.toLowerCase().includes("error")) {
          responseText = "I see you're mentioning a bug. Could you provide the error message or the code snippet causing the issue?";
        } else if (message.toLowerCase().includes("explain")) {
          responseText = "I'd be happy to explain that. Please share the specific code block you're interested in.";
        } else if (context) {
          responseText = `I see you're working on "${context.language}" code. That's a great choice! How can I help with your ${context.language} project?`;
        }

        // Simulate network delay
        setTimeout(() => {
          res.json({ response: responseText });
        }, 1000);
        return;
      }

      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const systemPrompt = `You are an expert coding assistant. 
      Context: The user is working on a project in ${context?.language || 'unknown language'}.
      Current code context: ${JSON.stringify(context?.code || [])}
      
      Provide helpful, concise, and accurate coding advice.`;

      const completion = await openai.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],
        model: "gpt-3.5-turbo",
      });

      res.json({ response: completion.choices[0].message.content });
    } catch (error: any) {
      console.error("AI Error:", error);
      // Fallback to mock response on error
      res.json({ response: "I'm having trouble connecting to the AI service right now. Please try again later." });
    }
  });

  return httpServer;
}

