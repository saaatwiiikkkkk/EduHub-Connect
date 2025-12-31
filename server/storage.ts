import { 
  type User, type InsertUser, 
  type Post, type InsertPost,
  type Project, type InsertProject,
  type Skill, type InsertSkill,
  type Story, type InsertStory,
  type Comment, type InsertComment,
  type Follow, type Notification, type PostReaction, type Message, type InsertMessage,
  type CloneRequest, type InsertCloneRequest,
  type Resource, type InsertResource,
  type Event, type InsertEvent,
  type Guild, type InsertGuild,
  type GuildMember,
  type GuildAnnouncement, type InsertGuildAnnouncement,
  type GuildMessage, type InsertGuildMessage,
  type GuildResource, type InsertGuildResource,
  type GuildEvent, type InsertGuildEvent,
  type GuildMessageReaction,
  type GuildPoll, type InsertGuildPoll,
  type GuildPollVote, type InsertGuildPollVote,
  users, posts, comments, stories, projects, skills, follows, notifications, postReactions, projectCollaborators, messages, cloneRequests, resources, events,
  guilds, guildMembers, guildAnnouncements, guildMessages, guildResources, guildEvents, guildMessageReactions, guildPolls, guildPollVotes
} from "@shared/schema";
import { randomUUID, randomBytes } from "crypto";
import { db as _db } from "./db";
import { eq, desc, gt, and, like, inArray, or, asc, notInArray } from "drizzle-orm";

const db = _db as NonNullable<typeof _db>;

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  addPoints(userId: string, points: number): Promise<User>;
  getSuggestedUsers(userId: string): Promise<User[]>;

  createPost(userId: string, post: InsertPost): Promise<Post>;
  updatePost(id: string, post: Partial<InsertPost>): Promise<Post>;
  getPosts(): Promise<(Post & { author: string; role: string; avatar: string })[]>;
  getFollowingPosts(userId: string): Promise<(Post & { author: string; role: string; avatar: string })[]>;
  deletePost(id: string): Promise<void>;

  addReaction(userId: string, postId: string, type: string): Promise<void>;
  removeReaction(userId: string, postId: string): Promise<void>;
  getReactions(postId: string): Promise<PostReaction[]>;

  createComment(userId: string, comment: InsertComment): Promise<Comment>;
  getComments(postId: string): Promise<(Comment & { author: string })[]>;

  createStory(userId: string, story: InsertStory): Promise<Story>;
  getActiveStories(viewerId: string): Promise<(Story & { author: string; avatar: string })[]>;
  deleteStory(id: string): Promise<void>;

  createProject(userId: string, project: InsertProject): Promise<Project>;
  getProject(id: string): Promise<Project | undefined>;
  getProjects(userId: string): Promise<Project[]>;
  getAllProjects(): Promise<Project[]>;
  getPublicProjects(): Promise<Project[]>;
  searchProjects(query: string): Promise<Project[]>;
  deleteProject(id: string): Promise<void>;
  forkProject(userId: string, projectId: string): Promise<Project>;
  updateProject(projectId: string, updates: Partial<InsertProject>, updaterId?: string): Promise<Project>;
  
  // Collaboration
  inviteCollaborator(projectId: string, userId: string): Promise<void>;
  removeCollaborator(projectId: string, userId: string): Promise<void>;
  getProjectCollaborators(projectId: string): Promise<{user: User, status: string}[]>;
  respondToCollaboration(projectId: string, userId: string, status: 'accepted' | 'rejected'): Promise<void>;
  getCollaboratedProjects(userId: string): Promise<Project[]>;
  getProjectInvitations(userId: string): Promise<Project[]>;

  // Clone Requests
  createCloneRequest(requesterId: string, projectId: string, ownerId: string): Promise<void>;
  respondToCloneRequest(requestId: string, status: 'accepted' | 'rejected'): Promise<void>;
  getCloneRequest(requesterId: string, projectId: string): Promise<CloneRequest | undefined>;
  getSentCloneRequests(userId: string): Promise<CloneRequest[]>;

  createSkill(userId: string, skill: InsertSkill): Promise<Skill>;
  deleteSkill(id: string): Promise<void>;

  createMessage(senderId: string, message: InsertMessage): Promise<Message>;
  getMessages(user1Id: string, user2Id: string): Promise<Message[]>;
  getMessage(id: string): Promise<Message | undefined>;
  updateMessage(id: string, content: string): Promise<Message>;
  deleteMessage(id: string): Promise<void>;
  markMessagesAsRead(senderId: string, receiverId: string): Promise<void>;
  getUnreadMessageCount(userId: string): Promise<number>;
  getSkills(userId: string): Promise<Skill[]>;
  getLeaderboard(): Promise<User[]>;
  
  // Social
  searchUsers(query: string): Promise<User[]>;
  followUser(followerId: string, followingId: string): Promise<void>;
  unfollowUser(followerId: string, followingId: string): Promise<void>;
  getFollowers(userId: string): Promise<User[]>;
  getFollowing(userId: string): Promise<User[]>;

  // Notifications
  getNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(id: string): Promise<void>;
  createNotification(userId: string, type: string, message: string, relatedId?: string): Promise<void>;
  deleteNotification(id: string): Promise<void>;
  clearNotifications(userId: string): Promise<void>;

  // Resources
  createResource(userId: string, resource: InsertResource): Promise<Resource>;
  getResources(): Promise<(Resource & { author: string })[]>;
  deleteResource(id: string): Promise<void>;

  // Events
  createEvent(organizerId: string, event: InsertEvent): Promise<Event>;
  getEvents(): Promise<Event[]>;
  deleteEvent(id: string): Promise<void>;

  // Guilds
  createGuild(hostId: string, guild: InsertGuild): Promise<Guild>;
  getGuild(id: string): Promise<Guild | undefined>;
  getGuildByShareCode(shareCode: string): Promise<Guild | undefined>;
  getAllGuilds(): Promise<Guild[]>;
  getUserGuilds(userId: string): Promise<Guild[]>;
  joinGuild(guildId: string, userId: string, role?: string, status?: string): Promise<void>;
  leaveGuild(guildId: string, userId: string): Promise<void>;
  deleteGuild(id: string): Promise<void>;
  getGuildMembers(guildId: string): Promise<(GuildMember & { user: User })[]>;
  getGuildJoinRequests(guildId: string): Promise<(GuildMember & { user: User })[]>;
  updateGuildMemberRole(guildId: string, userId: string, role: string): Promise<void>;
  updateGuildMemberStatus(guildId: string, userId: string, status: string): Promise<void>;
  removeGuildMember(guildId: string, userId: string): Promise<void>;
  updateGuildSettings(guildId: string, isChatEnabled: boolean): Promise<void>;
  
  // Guild Content
  createGuildAnnouncement(guildId: string, authorId: string, announcement: InsertGuildAnnouncement): Promise<GuildAnnouncement>;
  getGuildAnnouncements(guildId: string): Promise<(GuildAnnouncement & { author: User })[]>;
  deleteGuildAnnouncement(id: string): Promise<void>;
  updateGuildAnnouncementPin(id: string, isPinned: boolean): Promise<void>;
  createGuildMessage(guildId: string, senderId: string, message: InsertGuildMessage): Promise<GuildMessage>;
  getGuildMessages(guildId: string): Promise<(GuildMessage & { sender: User, reactions: GuildMessageReaction[] })[]>;
  updateGuildMessage(id: string, content: string): Promise<void>;
  deleteGuildMessage(id: string): Promise<void>;
  clearGuildMessages(guildId: string): Promise<void>;

  // Guild Resources
  createGuildResource(guildId: string, uploaderId: string, resource: InsertGuildResource): Promise<GuildResource>;
  getGuildResources(guildId: string): Promise<(GuildResource & { uploader: User })[]>;
  deleteGuildResource(id: string): Promise<void>;

  // Guild Events
  createGuildEvent(guildId: string, organizerId: string, event: InsertGuildEvent): Promise<GuildEvent>;
  getGuildEvents(guildId: string): Promise<(GuildEvent & { organizer: User })[]>;
  deleteGuildEvent(id: string): Promise<void>;

  // Guild Message Reactions
  addGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void>;
  removeGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void>;
  getGuildMessageReactions(messageId: string): Promise<GuildMessageReaction[]>;

  // Guild Polls
  createGuildPoll(guildId: string, creatorId: string, poll: InsertGuildPoll): Promise<GuildPoll>;
  getGuildPolls(guildId: string): Promise<(GuildPoll & { creator: User, votes: GuildPollVote[] })[]>;
  voteGuildPoll(pollId: string, userId: string, optionIndex: number): Promise<void>;
  deleteGuildPoll(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private posts: Map<string, Post>;
  private comments: Map<string, Comment>;
  private stories: Map<string, Story>;
  private resources: Map<string, Resource>;
  private events: Map<string, Event>;
  private projects: Map<string, Project>;
  private skills: Map<string, Skill>;
  private messages: Map<string, Message>;
  private cloneRequests: Map<string, CloneRequest>;

  constructor() {
    this.users = new Map();
    this.posts = new Map();
    this.comments = new Map();
    this.stories = new Map();
    this.resources = new Map();
    this.events = new Map();
    this.projects = new Map();
    this.skills = new Map();
    this.messages = new Map();
    this.cloneRequests = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      role: insertUser.role || "Student",
      bio: insertUser.bio || "",
      avatar: insertUser.avatar || "",
      name: insertUser.name || null,
      location: insertUser.location || null,
      instagram: insertUser.instagram || null,
      linkedin: insertUser.linkedin || null,
      github: insertUser.github || null,
      points: 0,
      badges: []
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
  }

  async addPoints(userId: string, points: number): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");
    const updatedUser = { ...user, points: (user.points || 0) + points };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async getSuggestedUsers(userId: string): Promise<User[]> {
    // Simple implementation for MemStorage: return random users not followed
    // This is just a placeholder as MemStorage is likely not used in production
    return Array.from(this.users.values())
      .filter(u => u.id !== userId)
      .slice(0, 5);
  }

  async createPost(userId: string, insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const post: Post = { 
      ...insertPost, 
      id, 
      userId, 
      likes: 0, 
      createdAt: new Date(),
      image: insertPost.image || null
    };
    this.posts.set(id, post);
    return post;
  }

  async getPosts(): Promise<(Post & { author: string; role: string; avatar: string })[]> {
    const allPosts = Array.from(this.posts.values()).sort((a, b) => 
      (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
    );
    
    return allPosts.map(post => {
      const user = this.users.get(post.userId);
      return {
        ...post,
        author: user?.username || "Unknown",
        role: user?.role || "Student",
        avatar: user?.avatar || "AC"
      };
    });
  }

  async getFollowingPosts(userId: string): Promise<(Post & { author: string; role: string; avatar: string })[]> {
    // Since MemStorage doesn't implement following, just return own posts
    const allPosts = Array.from(this.posts.values())
      .filter(post => post.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
    
    return allPosts.map(post => {
      const user = this.users.get(post.userId);
      return {
        ...post,
        author: user?.username || "Unknown",
        role: user?.role || "Student",
        avatar: user?.avatar || "AC"
      };
    });
  }

  async deletePost(id: string): Promise<void> {
    this.posts.delete(id);
  }

  async updatePost(id: string, updates: Partial<InsertPost>): Promise<Post> {
    const post = this.posts.get(id);
    if (!post) throw new Error("Post not found");
    const updatedPost = { ...post, ...updates };
    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async addReaction(userId: string, postId: string, type: string): Promise<void> {
    // Not implemented
  }

  async removeReaction(userId: string, postId: string): Promise<void> {
    // Not implemented
  }

  async getReactions(postId: string): Promise<PostReaction[]> {
    return [];
  }

  async createComment(userId: string, insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = {
      ...insertComment,
      id,
      userId,
      createdAt: new Date()
    };
    this.comments.set(id, comment);
    return comment;
  }

  async getComments(postId: string): Promise<(Comment & { author: string })[]> {
    const allComments = Array.from(this.comments.values())
      .filter(c => c.postId === postId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
    
    return allComments.map(comment => {
      const user = this.users.get(comment.userId);
      return {
        ...comment,
        author: user?.username || "Unknown"
      };
    });
  }

  async createStory(userId: string, insertStory: InsertStory): Promise<Story> {
    const id = randomUUID();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour expiry

    const story: Story = {
      ...insertStory,
      id,
      userId,
      createdAt: new Date(),
      expiresAt,
      content: insertStory.content || null,
      mediaUrl: insertStory.mediaUrl || null,
      type: insertStory.type || "image"
    };
    this.stories.set(id, story);
    return story;
  }
  async deleteStory(id: string): Promise<void> {
    this.stories.delete(id);
  }

  async getActiveStories(viewerId: string): Promise<(Story & { author: string; avatar: string })[]> {
    const now = new Date();
    const activeStories = Array.from(this.stories.values())
      .filter(s => s.expiresAt > now)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));

    return activeStories.map(story => {
      const user = this.users.get(story.userId);
      return {
        ...story,
        author: user?.username || "Unknown",
        avatar: user?.avatar || "AC"
      };
    });
  }

  async createProject(userId: string, insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = { 
      ...insertProject, 
      id, 
      userId, 
      stars: 0, 
      updatedAt: new Date(),
      code: insertProject.code || "",
      language: insertProject.language || "javascript",
      description: insertProject.description || null,
      isPublic: insertProject.isPublic ?? true,
      forkedFrom: null,
      lastUpdatedBy: null
    };
    this.projects.set(id, project);
    return project;
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjects(userId: string): Promise<Project[]> {
    return Array.from(this.projects.values()).filter(
      (project) => project.userId === userId,
    );
  }

  async getAllProjects(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async getPublicProjects(): Promise<Project[]> {
    return Array.from(this.projects.values()).filter(p => p.isPublic);
  }

  async searchProjects(query: string): Promise<Project[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.projects.values()).filter(p => 
      p.isPublic && (
        p.name.toLowerCase().includes(lowerQuery) || 
        p.description?.toLowerCase().includes(lowerQuery)
      )
    );
  }

  async deleteProject(id: string): Promise<void> {
    this.projects.delete(id);
  }

  async forkProject(userId: string, projectId: string): Promise<Project> {
    const original = this.projects.get(projectId);
    if (!original) throw new Error("Project not found");

    const id = randomUUID();
    const project: Project = {
      ...original,
      id,
      userId,
      name: `${original.name} (Fork)`,
      forkedFrom: original.id,
      updatedAt: new Date(),
      stars: 0
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(projectId: string, updates: Partial<InsertProject>, updaterId?: string): Promise<Project> {
    const project = this.projects.get(projectId);
    if (!project) throw new Error("Project not found");
    const updated = { 
      ...project, 
      ...updates, 
      updatedAt: new Date(),
      lastUpdatedBy: updaterId || project.lastUpdatedBy 
    };
    this.projects.set(projectId, updated);
    return updated;
  }

  async inviteCollaborator(projectId: string, userId: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async removeCollaborator(projectId: string, userId: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async getProjectCollaborators(projectId: string): Promise<{user: User, status: string}[]> {
    return [];
  }

  async respondToCollaboration(projectId: string, userId: string, status: 'accepted' | 'rejected'): Promise<void> {
    // Not implemented for MemStorage
  }

  async getCollaboratedProjects(userId: string): Promise<Project[]> {
    return [];
  }

  async getProjectInvitations(userId: string): Promise<Project[]> {
    return [];
  }

  async createCloneRequest(requesterId: string, projectId: string, ownerId: string): Promise<void> {
    const id = randomUUID();
    const request: CloneRequest = {
      id,
      projectId,
      requesterId,
      ownerId,
      status: "pending",
      createdAt: new Date()
    };
    this.cloneRequests.set(id, request);
  }

  async respondToCloneRequest(requestId: string, status: 'accepted' | 'rejected'): Promise<void> {
    const request = this.cloneRequests.get(requestId);
    if (request) {
      request.status = status;
      this.cloneRequests.set(requestId, request);
      
      if (status === 'accepted') {
        await this.forkProject(request.requesterId, request.projectId);
      }
    }
  }

  async getCloneRequest(requesterId: string, projectId: string): Promise<CloneRequest | undefined> {
    return Array.from(this.cloneRequests.values()).find(
      r => r.requesterId === requesterId && r.projectId === projectId && r.status === 'pending'
    );
  }

  async getSentCloneRequests(userId: string): Promise<CloneRequest[]> {
    return Array.from(this.cloneRequests.values()).filter(
      r => r.requesterId === userId && r.status === 'pending'
    );
  }

  async createSkill(userId: string, insertSkill: InsertSkill): Promise<Skill> {
    const id = randomUUID();
    const skill: Skill = { 
      ...insertSkill, 
      id, 
      userId,
      fullMark: insertSkill.fullMark || 150
    };
    this.skills.set(id, skill);
    return skill;
  }

  async getSkills(userId: string): Promise<Skill[]> {
    return Array.from(this.skills.values()).filter(
      (skill) => skill.userId === userId,
    );
  }

  async deleteSkill(id: string): Promise<void> {
    this.skills.delete(id);
  }

  async getLeaderboard(): Promise<User[]> {
    return Array.from(this.users.values())
      .sort((a, b) => (b.points || 0) - (a.points || 0))
      .slice(0, 10);
  }

  async searchUsers(query: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.username.includes(query));
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async getFollowers(userId: string): Promise<User[]> {
    return [];
  }

  async getFollowing(userId: string): Promise<User[]> {
    return [];
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return [];
  }

  async markNotificationAsRead(id: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async createNotification(userId: string, type: string, message: string, relatedId?: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async deleteNotification(id: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async clearNotifications(userId: string): Promise<void> {
    // Not implemented for MemStorage
  }

  async createMessage(senderId: string, insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      senderId,
      receiverId: insertMessage.receiverId,
      content: insertMessage.content,
      read: false,
      createdAt: new Date(),
      editedAt: null,
      attachments: (insertMessage.attachments as any) || null,
    };
    this.messages.set(id, message);
    return message;
  }

  async getMessages(user1Id: string, user2Id: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(
        (m) =>
          (m.senderId === user1Id && m.receiverId === user2Id) ||
          (m.senderId === user2Id && m.receiverId === user1Id)
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async updateMessage(id: string, content: string): Promise<Message> {
    const message = this.messages.get(id);
    if (!message) throw new Error("Message not found");
    const updatedMessage = { ...message, content, editedAt: new Date() };
    this.messages.set(id, updatedMessage);
    return updatedMessage;
  }

  async deleteMessage(id: string): Promise<void> {
    this.messages.delete(id);
  }

  async markMessagesAsRead(senderId: string, receiverId: string): Promise<void> {
    for (const message of Array.from(this.messages.values())) {
      if (
        message.senderId === senderId &&
        message.receiverId === receiverId &&
        !message.read
      ) {
        this.messages.set(message.id, { ...message, read: true });
      }
    }
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    return Array.from(this.messages.values()).filter(
      (m) => m.receiverId === userId && !m.read
    ).length;
  }

  async createResource(userId: string, resource: InsertResource): Promise<Resource> {
    const id = randomUUID();
    const newResource: Resource = {
      ...resource,
      id,
      userId,
      createdAt: new Date(),
    };
    this.resources.set(id, newResource);
    return newResource;
  }

  async getResources(): Promise<(Resource & { author: string })[]> {
    return Array.from(this.resources.values()).map(resource => {
      const user = this.users.get(resource.userId);
      return {
        ...resource,
        author: user ? user.username : "Unknown",
      };
    });
  }

  async deleteResource(id: string): Promise<void> {
    this.resources.delete(id);
  }

  async createEvent(organizerId: string, event: InsertEvent): Promise<Event> {
    const id = randomUUID();
    const newEvent: Event = {
      ...event,
      id,
      organizerId,
      createdAt: new Date(),
    };
    this.events.set(id, newEvent);
    return newEvent;
  }

  async getEvents(): Promise<Event[]> {
    return Array.from(this.events.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async deleteEvent(id: string): Promise<void> {
    this.events.delete(id);
  }

  // Guilds
  async createGuild(hostId: string, guild: InsertGuild): Promise<Guild> {
    throw new Error("Method not implemented.");
  }
  async getGuild(id: string): Promise<Guild | undefined> {
    throw new Error("Method not implemented.");
  }
  async getGuildByShareCode(shareCode: string): Promise<Guild | undefined> {
    throw new Error("Method not implemented.");
  }
  async getAllGuilds(): Promise<Guild[]> {
    throw new Error("Method not implemented.");
  }
  async getUserGuilds(userId: string): Promise<Guild[]> {
    throw new Error("Method not implemented.");
  }
  async joinGuild(guildId: string, userId: string, role?: string, status?: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async leaveGuild(guildId: string, userId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async deleteGuild(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async getGuildMembers(guildId: string): Promise<(GuildMember & { user: User })[]> {
    throw new Error("Method not implemented.");
  }
  async getGuildJoinRequests(guildId: string): Promise<(GuildMember & { user: User })[]> {
    throw new Error("Method not implemented.");
  }
  async updateGuildMemberRole(guildId: string, userId: string, role: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async updateGuildMemberStatus(guildId: string, userId: string, status: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async removeGuildMember(guildId: string, userId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async updateGuildSettings(guildId: string, isChatEnabled: boolean): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async createGuildAnnouncement(guildId: string, authorId: string, announcement: InsertGuildAnnouncement): Promise<GuildAnnouncement> {
    throw new Error("Method not implemented.");
  }
  async getGuildAnnouncements(guildId: string): Promise<(GuildAnnouncement & { author: User })[]> {
    throw new Error("Method not implemented.");
  }
  async deleteGuildAnnouncement(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async updateGuildAnnouncementPin(id: string, isPinned: boolean): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async createGuildMessage(guildId: string, senderId: string, message: InsertGuildMessage): Promise<GuildMessage> {
    throw new Error("Method not implemented.");
  }
  async getGuildMessages(guildId: string): Promise<(GuildMessage & { sender: User, reactions: GuildMessageReaction[] })[]> {
    throw new Error("Method not implemented.");
  }
  async updateGuildMessage(id: string, content: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async deleteGuildMessage(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async clearGuildMessages(guildId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }

  async createGuildResource(guildId: string, uploaderId: string, resource: InsertGuildResource): Promise<GuildResource> {
    throw new Error("Method not implemented.");
  }
  async getGuildResources(guildId: string): Promise<(GuildResource & { uploader: User })[]> {
    throw new Error("Method not implemented.");
  }
  async deleteGuildResource(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async createGuildEvent(guildId: string, organizerId: string, event: InsertGuildEvent): Promise<GuildEvent> {
    throw new Error("Method not implemented.");
  }
  async getGuildEvents(guildId: string): Promise<(GuildEvent & { organizer: User })[]> {
    throw new Error("Method not implemented.");
  }
  async deleteGuildEvent(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async addGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async removeGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async getGuildMessageReactions(messageId: string): Promise<GuildMessageReaction[]> {
    throw new Error("Method not implemented.");
  }

  async createGuildPoll(guildId: string, creatorId: string, poll: InsertGuildPoll): Promise<GuildPoll> {
    throw new Error("Method not implemented.");
  }
  async getGuildPolls(guildId: string): Promise<(GuildPoll & { creator: User, votes: GuildPollVote[] })[]> {
    throw new Error("Method not implemented.");
  }
  async voteGuildPoll(pollId: string, userId: string, optionIndex: number): Promise<void> {
    throw new Error("Method not implemented.");
  }
  async deleteGuildPoll(id: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      points: 0, 
      badges: [],
      role: insertUser.role || "Student",
      bio: insertUser.bio || null,
      avatar: insertUser.avatar || null,
      name: insertUser.name || null,
      location: insertUser.location || null,
      instagram: insertUser.instagram || null,
      linkedin: insertUser.linkedin || null,
      github: insertUser.github || null
    };
    await db.insert(users).values(user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    await db.update(users).set(updates).where(eq(users.id, id));
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) throw new Error("User not found");
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async addPoints(userId: string, points: number): Promise<User> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) throw new Error("User not found");
    
    const newPoints = (user.points || 0) + points;
    await db.update(users).set({ points: newPoints }).where(eq(users.id, userId));
    
    const [updatedUser] = await db.select().from(users).where(eq(users.id, userId));
    return updatedUser;
  }

  async getSuggestedUsers(userId: string): Promise<User[]> {
    const following = await db.select().from(follows).where(eq(follows.followerId, userId));
    const followingIds = following.map(f => f.followingId);
    followingIds.push(userId); // Exclude self

    return await db
      .select()
      .from(users)
      .where(notInArray(users.id, followingIds))
      .orderBy(desc(users.points))
      .limit(5);
  }

  async createPost(userId: string, insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const post: Post = { 
      ...insertPost, 
      id, 
      userId, 
      likes: 0, 
      createdAt: new Date(),
      image: insertPost.image || null 
    };
    await db.insert(posts).values(post);

    // Notify followers
    const followers = await this.getFollowers(userId);
    const author = await this.getUser(userId);
    
    if (author) {
      for (const follower of followers) {
        await this.createNotification(
          follower.id,
          "post",
          `${author.username} posted a new update`,
          id
        );
      }
    }

    return post;
  }

  async getPosts(): Promise<(Post & { author: string; role: string; avatar: string })[]> {
    const result = await db
      .select({
        post: posts,
        user: users,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt));

    return result.map(({ post, user }) => ({
      ...post,
      author: user?.username || "Unknown",
      role: user?.role || "Student",
      avatar: user?.avatar || "AC"
    }));
  }

  async getFollowingPosts(userId: string): Promise<(Post & { author: string; role: string; avatar: string })[]> {
    const following = await this.getFollowing(userId);
    const followingIds = following.map(u => u.id);
    followingIds.push(userId); // Add self

    const result = await db
      .select({
        post: posts,
        user: users,
      })
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .where(inArray(posts.userId, followingIds))
      .orderBy(desc(posts.createdAt));

    return result.map(({ post, user }) => ({
      ...post,
      author: user?.username || "Unknown",
      role: user?.role || "Student",
      avatar: user?.avatar || "AC"
    }));
  }

  async deletePost(id: string): Promise<void> {
    await db.delete(posts).where(eq(posts.id, id));
  }

  async updatePost(id: string, updates: Partial<InsertPost>): Promise<Post> {
    const [updatedPost] = await db
      .update(posts)
      .set(updates)
      .where(eq(posts.id, id))
      .returning();
    
    if (!updatedPost) throw new Error("Post not found");
    return updatedPost;
  }

  async addReaction(userId: string, postId: string, type: string): Promise<void> {
    const [existing] = await db
      .select()
      .from(postReactions)
      .where(
        and(
          eq(postReactions.userId, userId),
          eq(postReactions.postId, postId)
        )
      );

    if (existing) {
      if (existing.type !== type) {
        await db
          .update(postReactions)
          .set({ type })
          .where(eq(postReactions.id, existing.id));
      }
      return;
    }

    const id = randomUUID();
    await db.insert(postReactions).values({
      id,
      userId,
      postId,
      type,
      createdAt: new Date(),
    });

    const [post] = await db.select().from(posts).where(eq(posts.id, postId));
    if (post && post.userId !== userId) {
      const user = await this.getUser(userId);
      await this.createNotification(
        post.userId,
        "like",
        `${user?.username || "Someone"} reacted to your post`,
        postId
      );
    }
  }

  async removeReaction(userId: string, postId: string): Promise<void> {
    await db
      .delete(postReactions)
      .where(
        and(
          eq(postReactions.userId, userId),
          eq(postReactions.postId, postId)
        )
      );
  }

  async getReactions(postId: string): Promise<PostReaction[]> {
    return await db
      .select()
      .from(postReactions)
      .where(eq(postReactions.postId, postId));
  }

  async createComment(userId: string, insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = { 
      ...insertComment, 
      id, 
      userId, 
      createdAt: new Date() 
    };
    await db.insert(comments).values(comment);
    return comment;
  }

  async getComments(postId: string): Promise<(Comment & { author: string })[]> {
    const result = await db
      .select({
        comment: comments,
        user: users,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.postId, postId))
      .orderBy(comments.createdAt);

    return result.map(({ comment, user }) => ({
      ...comment,
      author: user?.username || "Unknown"
    }));
  }

  async createStory(userId: string, insertStory: InsertStory): Promise<Story> {
    const id = randomUUID();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    
    const story: Story = { 
      ...insertStory, 
      id, 
      userId, 
      createdAt: new Date(), 
      expiresAt,
      content: insertStory.content || null,
      mediaUrl: insertStory.mediaUrl || null,
      type: insertStory.type || "image"
    };
    
    await db.insert(stories).values(story);
    return story;
  }

  async deleteStory(id: string): Promise<void> {
    await db.delete(stories).where(eq(stories.id, id));
  }

  async getActiveStories(viewerId: string): Promise<(Story & { author: string; avatar: string })[]> {
    const now = new Date();
    
    // Get list of users the viewer is following
    const following = await db
      .select({ followingId: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, viewerId));
      
    const followingIds = following.map(f => f.followingId);
    followingIds.push(viewerId); // Include self

    const result = await db
      .select({
        story: stories,
        user: users,
      })
      .from(stories)
      .leftJoin(users, eq(stories.userId, users.id))
      .where(
        and(
          gt(stories.expiresAt, now),
          inArray(stories.userId, followingIds)
        )
      )
      .orderBy(desc(stories.createdAt));

    return result.map(({ story, user }) => ({
      ...story,
      author: user?.username || "Unknown",
      avatar: user?.avatar || "AC"
    }));
  }

  async createProject(userId: string, insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = { 
      ...insertProject, 
      id, 
      userId, 
      stars: 0, 
      updatedAt: new Date(),
      description: insertProject.description || null,
      code: insertProject.code || "",
      language: insertProject.language || "javascript",
      isPublic: insertProject.isPublic ?? true,
      forkedFrom: null,
      lastUpdatedBy: null
    };
    await db.insert(projects).values(project);
    return project;
  }

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async getProjects(userId: string): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.userId, userId));
  }

  async getAllProjects(): Promise<Project[]> {
    return await db.select().from(projects);
  }

  async getPublicProjects(): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.isPublic, true));
  }

  async searchProjects(query: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.isPublic, true),
          or(
            like(projects.name, `%${query}%`),
            like(projects.description, `%${query}%`)
          )
        )
      );
  }

  async deleteProject(id: string): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  async forkProject(userId: string, projectId: string): Promise<Project> {
    const [original] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!original) throw new Error("Project not found");

    const id = randomUUID();
    const project: Project = {
      id,
      userId,
      name: `${original.name} (Fork)`,
      description: original.description,
      code: original.code,
      language: original.language,
      isPublic: true,
      forkedFrom: original.id,
      stars: 0,
      updatedAt: new Date(),
      lastUpdatedBy: null
    };

    await db.insert(projects).values(project);
    return project;
  }

  async updateProject(projectId: string, updates: Partial<InsertProject>, updaterId?: string): Promise<Project> {
    await db.update(projects).set({ 
      ...updates, 
      updatedAt: new Date(),
      lastUpdatedBy: updaterId 
    }).where(eq(projects.id, projectId));
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!project) throw new Error("Project not found");
    return project;
  }

  async inviteCollaborator(projectId: string, userId: string): Promise<void> {
    const [existing] = await db.select().from(projectCollaborators).where(
      and(
        eq(projectCollaborators.projectId, projectId),
        eq(projectCollaborators.userId, userId)
      )
    );
    if (existing) return;

    const id = randomUUID();
    await db.insert(projectCollaborators).values({
      id,
      projectId,
      userId,
      status: "pending",
      createdAt: new Date()
    });

    // Notify user
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    const [inviter] = await db.select().from(users).where(eq(users.id, project.userId));
    
    await this.createNotification(
      userId,
      "collaboration_request",
      `${inviter?.username} invited you to collaborate on ${project?.name}`,
      projectId
    );
  }

  async removeCollaborator(projectId: string, userId: string): Promise<void> {
    await db.delete(projectCollaborators).where(
      and(
        eq(projectCollaborators.projectId, projectId),
        eq(projectCollaborators.userId, userId)
      )
    );
  }

  async getProjectCollaborators(projectId: string): Promise<{user: User, status: string}[]> {
    const result = await db
      .select({
        user: users,
        status: projectCollaborators.status
      })
      .from(projectCollaborators)
      .innerJoin(users, eq(projectCollaborators.userId, users.id))
      .where(eq(projectCollaborators.projectId, projectId));
      
    return result.map(r => ({ user: r.user, status: r.status || "pending" }));
  }

  async respondToCollaboration(projectId: string, userId: string, status: 'accepted' | 'rejected'): Promise<void> {
    if (status === 'rejected') {
      await db.delete(projectCollaborators).where(
        and(
          eq(projectCollaborators.projectId, projectId),
          eq(projectCollaborators.userId, userId)
        )
      );
    } else {
      await db.update(projectCollaborators)
        .set({ status: 'accepted' })
        .where(
          and(
            eq(projectCollaborators.projectId, projectId),
            eq(projectCollaborators.userId, userId)
          )
        );
    }
  }

  async getCollaboratedProjects(userId: string): Promise<Project[]> {
    const result = await db
      .select({
        project: projects
      })
      .from(projectCollaborators)
      .innerJoin(projects, eq(projectCollaborators.projectId, projects.id))
      .where(
        and(
          eq(projectCollaborators.userId, userId),
          eq(projectCollaborators.status, 'accepted')
        )
      );
      
    return result.map(r => r.project);
  }

  async getProjectInvitations(userId: string): Promise<Project[]> {
    const result = await db
      .select({
        project: projects
      })
      .from(projectCollaborators)
      .innerJoin(projects, eq(projectCollaborators.projectId, projects.id))
      .where(
        and(
          eq(projectCollaborators.userId, userId),
          eq(projectCollaborators.status, 'pending')
        )
      );
      
    return result.map(r => r.project);
  }

  async createCloneRequest(requesterId: string, projectId: string, ownerId: string): Promise<void> {
    const [existing] = await db.select().from(cloneRequests).where(
      and(
        eq(cloneRequests.projectId, projectId),
        eq(cloneRequests.requesterId, requesterId),
        eq(cloneRequests.status, "pending")
      )
    );
    if (existing) return;

    const id = randomUUID();
    await db.insert(cloneRequests).values({
      id,
      projectId,
      requesterId,
      ownerId,
      status: "pending",
      createdAt: new Date()
    });

    // Notify owner
    const [requester] = await db.select().from(users).where(eq(users.id, requesterId));
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    
    await this.createNotification(
      ownerId,
      "clone_request",
      `${requester?.username} requested to clone ${project?.name}`,
      id // Use request ID as relatedId
    );
  }

  async respondToCloneRequest(requestId: string, status: 'accepted' | 'rejected'): Promise<void> {
    await db.update(cloneRequests).set({ status }).where(eq(cloneRequests.id, requestId));
    
    const [request] = await db.select().from(cloneRequests).where(eq(cloneRequests.id, requestId));
    if (!request) return;

    if (status === 'accepted') {
      await this.forkProject(request.requesterId, request.projectId);
      
      // Notify requester
      const [project] = await db.select().from(projects).where(eq(projects.id, request.projectId));
      await this.createNotification(
        request.requesterId,
        "system",
        `Your request to clone ${project?.name} was accepted`,
        project?.id
      );
    }
  }

  async getCloneRequest(requesterId: string, projectId: string): Promise<CloneRequest | undefined> {
    const [request] = await db.select().from(cloneRequests).where(
      and(
        eq(cloneRequests.projectId, projectId),
        eq(cloneRequests.requesterId, requesterId),
        eq(cloneRequests.status, "pending")
      )
    );
    return request;
  }

  async getSentCloneRequests(userId: string): Promise<CloneRequest[]> {
    return await db.select().from(cloneRequests).where(
      and(
        eq(cloneRequests.requesterId, userId),
        eq(cloneRequests.status, "pending")
      )
    );
  }

  async createSkill(userId: string, insertSkill: InsertSkill): Promise<Skill> {
    const id = randomUUID();
    const skill: Skill = { 
      ...insertSkill, 
      id, 
      userId,
      fullMark: insertSkill.fullMark || 150
    };
    await db.insert(skills).values(skill);
    return skill;
  }

  async deleteSkill(id: string): Promise<void> {
    await db.delete(skills).where(eq(skills.id, id));
  }

  async getSkills(userId: string): Promise<Skill[]> {
    return await db.select().from(skills).where(eq(skills.userId, userId));
  }

  async getLeaderboard(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.points))
      .limit(10);
  }

  async searchUsers(query: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(like(users.username, `%${query}%`));
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    const id = randomUUID();
    await db.insert(follows).values({
      id,
      followerId,
      followingId,
    });

    // Create notification for the user being followed
    const follower = await this.getUser(followerId);
    if (follower) {
      await this.createNotification(
        followingId,
        "follow",
        `${follower.username} started following you`,
        followerId
      );
    }
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    await db
      .delete(follows)
      .where(
        and(
          eq(follows.followerId, followerId),
          eq(follows.followingId, followingId)
        )
      );
  }

  async getFollowers(userId: string): Promise<User[]> {
    const result = await db
      .select({
        user: users,
      })
      .from(follows)
      .innerJoin(users, eq(follows.followerId, users.id))
      .where(eq(follows.followingId, userId));

    return result.map(({ user }) => user);
  }

  async getFollowing(userId: string): Promise<User[]> {
    const result = await db
      .select({
        user: users,
      })
      .from(follows)
      .innerJoin(users, eq(follows.followingId, users.id))
      .where(eq(follows.followerId, userId));

    return result.map(({ user }) => user);
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(id: string): Promise<void> {
    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, id));
  }

  async createNotification(userId: string, type: string, message: string, relatedId?: string): Promise<void> {
    const id = randomUUID();
    await db.insert(notifications).values({
      id,
      userId,
      type,
      message,
      relatedId,
      read: false,
      createdAt: new Date(),
    });
  }

  async deleteNotification(id: string): Promise<void> {
    await db.delete(notifications).where(eq(notifications.id, id));
  }

  async clearNotifications(userId: string): Promise<void> {
    await db.delete(notifications).where(eq(notifications.userId, userId));
  }

  async createMessage(senderId: string, insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      senderId,
      receiverId: insertMessage.receiverId,
      content: insertMessage.content,
      read: false,
      createdAt: new Date(),
      editedAt: null,
      attachments: (insertMessage.attachments as any) || null,
    };
    await db.insert(messages).values(message);
    return message;
  }

  async getMessages(user1Id: string, user2Id: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(
        or(
          and(eq(messages.senderId, user1Id), eq(messages.receiverId, user2Id)),
          and(eq(messages.senderId, user2Id), eq(messages.receiverId, user1Id))
        )
      )
      .orderBy(asc(messages.createdAt));
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message;
  }

  async updateMessage(id: string, content: string): Promise<Message> {
    const [updatedMessage] = await db
      .update(messages)
      .set({ content, editedAt: new Date() })
      .where(eq(messages.id, id))
      .returning();
    
    if (!updatedMessage) throw new Error("Message not found");
    return updatedMessage;
  }

  async deleteMessage(id: string): Promise<void> {
    await db.delete(messages).where(eq(messages.id, id));
  }

  async markMessagesAsRead(senderId: string, receiverId: string): Promise<void> {
    await db
      .update(messages)
      .set({ read: true })
      .where(
        and(
          eq(messages.senderId, senderId),
          eq(messages.receiverId, receiverId),
          eq(messages.read, false)
        )
      );
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    const result = await db
      .select()
      .from(messages)
      .where(and(eq(messages.receiverId, userId), eq(messages.read, false)));
    return result.length;
  }

  async createResource(userId: string, resource: InsertResource): Promise<Resource> {
    const id = randomUUID();
    const newResource: Resource = {
      ...resource,
      id,
      userId,
      createdAt: new Date(),
    };
    await db.insert(resources).values(newResource);
    return newResource;
  }

  async getResources(): Promise<(Resource & { author: string })[]> {
    const result = await db
      .select({
        resource: resources,
        user: users,
      })
      .from(resources)
      .innerJoin(users, eq(resources.userId, users.id))
      .orderBy(desc(resources.createdAt));

    return result.map(({ resource, user }) => ({
      ...resource,
      author: user.username,
    }));
  }

  async deleteResource(id: string): Promise<void> {
    await db.delete(resources).where(eq(resources.id, id));
  }

  async createEvent(organizerId: string, event: InsertEvent): Promise<Event> {
    const id = randomUUID();
    const newEvent: Event = {
      ...event,
      id,
      organizerId,
      createdAt: new Date(),
    };
    await db.insert(events).values(newEvent);
    return newEvent;
  }

  async getEvents(): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .orderBy(asc(events.date));
  }

  async deleteEvent(id: string): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  // Guilds
  async createGuild(hostId: string, guild: InsertGuild): Promise<Guild> {
    const id = randomUUID();
    const shareCode = randomBytes(3).toString('hex').toUpperCase();
    const newGuild: Guild = {
      ...guild,
      id,
      hostId,
      shareCode,
      isChatEnabled: true,
      isPrivate: guild.isPrivate ?? false,
      createdAt: new Date(),
    };
    await db.insert(guilds).values(newGuild);
    
    // Add host as a member with 'host' role
    await this.joinGuild(id, hostId, 'host');
    
    return newGuild;
  }

  async getGuild(id: string): Promise<Guild | undefined> {
    const [guild] = await db.select().from(guilds).where(eq(guilds.id, id));
    return guild;
  }

  async getGuildByShareCode(shareCode: string): Promise<Guild | undefined> {
    const [guild] = await db.select().from(guilds).where(eq(guilds.shareCode, shareCode));
    return guild;
  }

  async getAllGuilds(): Promise<Guild[]> {
    return await db.select().from(guilds).where(eq(guilds.isPrivate, false)).orderBy(desc(guilds.createdAt));
  }

  async getUserGuilds(userId: string): Promise<Guild[]> {
    const result = await db
      .select({
        guild: guilds,
      })
      .from(guildMembers)
      .innerJoin(guilds, eq(guildMembers.guildId, guilds.id))
      .where(and(eq(guildMembers.userId, userId), eq(guildMembers.status, 'active')))
      .orderBy(desc(guildMembers.joinedAt));

    return result.map(({ guild }) => guild);
  }

  async joinGuild(guildId: string, userId: string, role: string = 'member', status: string = 'active'): Promise<void> {
    const id = randomUUID();
    await db.insert(guildMembers).values({
      id,
      guildId,
      userId,
      role,
      status,
      joinedAt: new Date(),
    });
  }

  async leaveGuild(guildId: string, userId: string): Promise<void> {
    await db.delete(guildMembers).where(
      and(
        eq(guildMembers.guildId, guildId),
        eq(guildMembers.userId, userId)
      )
    );
  }

  async deleteGuild(id: string): Promise<void> {
    await db.delete(guildMembers).where(eq(guildMembers.guildId, id));
    await db.delete(guildAnnouncements).where(eq(guildAnnouncements.guildId, id));
    await db.delete(guildMessages).where(eq(guildMessages.guildId, id));
    await db.delete(guilds).where(eq(guilds.id, id));
  }

  async getGuildMembers(guildId: string): Promise<(GuildMember & { user: User })[]> {
    const result = await db
      .select({
        member: guildMembers,
        user: users,
      })
      .from(guildMembers)
      .innerJoin(users, eq(guildMembers.userId, users.id))
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.status, 'active')));

    return result.map(({ member, user }) => ({
      ...member,
      user,
    }));
  }

  async getGuildJoinRequests(guildId: string): Promise<(GuildMember & { user: User })[]> {
    const result = await db
      .select({
        member: guildMembers,
        user: users,
      })
      .from(guildMembers)
      .innerJoin(users, eq(guildMembers.userId, users.id))
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.status, 'pending')));

    return result.map(({ member, user }) => ({
      ...member,
      user,
    }));
  }

  async updateGuildMemberRole(guildId: string, userId: string, role: string): Promise<void> {
    await db
      .update(guildMembers)
      .set({ role })
      .where(
        and(
          eq(guildMembers.guildId, guildId),
          eq(guildMembers.userId, userId)
        )
      );
  }

  async updateGuildMemberStatus(guildId: string, userId: string, status: string): Promise<void> {
    await db
      .update(guildMembers)
      .set({ status })
      .where(
        and(
          eq(guildMembers.guildId, guildId),
          eq(guildMembers.userId, userId)
        )
      );
  }

  async removeGuildMember(guildId: string, userId: string): Promise<void> {
    await db.delete(guildMembers).where(
      and(
        eq(guildMembers.guildId, guildId),
        eq(guildMembers.userId, userId)
      )
    );
  }

  async updateGuildSettings(guildId: string, isChatEnabled: boolean): Promise<void> {
    await db
      .update(guilds)
      .set({ isChatEnabled })
      .where(eq(guilds.id, guildId));
  }

  async createGuildAnnouncement(guildId: string, authorId: string, announcement: InsertGuildAnnouncement): Promise<GuildAnnouncement> {
    const id = randomUUID();
    const newAnnouncement: GuildAnnouncement = {
      ...announcement,
      id,
      guildId,
      authorId,
      createdAt: new Date(),
      isPinned: false,
    };
    await db.insert(guildAnnouncements).values(newAnnouncement);
    return newAnnouncement;
  }

  async getGuildAnnouncements(guildId: string): Promise<(GuildAnnouncement & { author: User })[]> {
    const result = await db
      .select({
        announcement: guildAnnouncements,
        user: users,
      })
      .from(guildAnnouncements)
      .innerJoin(users, eq(guildAnnouncements.authorId, users.id))
      .where(eq(guildAnnouncements.guildId, guildId))
      .orderBy(desc(guildAnnouncements.isPinned), desc(guildAnnouncements.createdAt));

    return result.map(({ announcement, user }) => ({
      ...announcement,
      author: user,
    }));
  }

  async deleteGuildAnnouncement(id: string): Promise<void> {
    await db.delete(guildAnnouncements).where(eq(guildAnnouncements.id, id));
  }

  async updateGuildAnnouncementPin(id: string, isPinned: boolean): Promise<void> {
    await db
      .update(guildAnnouncements)
      .set({ isPinned })
      .where(eq(guildAnnouncements.id, id));
  }

  async createGuildMessage(guildId: string, senderId: string, message: InsertGuildMessage): Promise<GuildMessage> {
    const id = randomUUID();
    const newMessage: GuildMessage = {
      ...message,
      id,
      guildId,
      senderId,
      createdAt: new Date(),
      updatedAt: null,
      attachmentUrl: message.attachmentUrl ?? null,
      replyToId: message.replyToId ?? null,
    };
    await db.insert(guildMessages).values(newMessage);
    return newMessage;
  }

  async updateGuildMessage(id: string, content: string): Promise<void> {
    await db
      .update(guildMessages)
      .set({ content, updatedAt: new Date() })
      .where(eq(guildMessages.id, id));
  }

  async getGuildMessages(guildId: string): Promise<(GuildMessage & { sender: User, reactions: GuildMessageReaction[] })[]> {
    const messages = await db
      .select({
        message: guildMessages,
        user: users,
      })
      .from(guildMessages)
      .innerJoin(users, eq(guildMessages.senderId, users.id))
      .where(eq(guildMessages.guildId, guildId))
      .orderBy(asc(guildMessages.createdAt));

    const messageIds = messages.map(m => m.message.id);
    
    let reactions: GuildMessageReaction[] = [];
    if (messageIds.length > 0) {
       reactions = await db
        .select()
        .from(guildMessageReactions)
        .where(inArray(guildMessageReactions.messageId, messageIds));
    }

    return messages.map(({ message, user }) => ({
      ...message,
      sender: user,
      reactions: reactions.filter(r => r.messageId === message.id)
    }));
  }

  async deleteGuildMessage(id: string): Promise<void> {
    await db.delete(guildMessageReactions).where(eq(guildMessageReactions.messageId, id));
    await db.delete(guildMessages).where(eq(guildMessages.id, id));
  }

  async clearGuildMessages(guildId: string): Promise<void> {
    // Get all message IDs for this guild to delete their reactions
    const messages = await db
      .select({ id: guildMessages.id })
      .from(guildMessages)
      .where(eq(guildMessages.guildId, guildId));
    
    const messageIds = messages.map(m => m.id);
    
    if (messageIds.length > 0) {
      await db.delete(guildMessageReactions).where(inArray(guildMessageReactions.messageId, messageIds));
    }
    
    await db.delete(guildMessages).where(eq(guildMessages.guildId, guildId));
  }

  async createGuildResource(guildId: string, uploaderId: string, resource: InsertGuildResource): Promise<GuildResource> {
    const id = randomUUID();
    const newResource: GuildResource = {
      ...resource,
      id,
      guildId,
      userId: uploaderId,
      createdAt: new Date(),
    };
    await db.insert(guildResources).values(newResource);
    return newResource;
  }

  async getGuildResources(guildId: string): Promise<(GuildResource & { uploader: User })[]> {
    const result = await db
      .select({
        resource: guildResources,
        user: users,
      })
      .from(guildResources)
      .innerJoin(users, eq(guildResources.userId, users.id))
      .where(eq(guildResources.guildId, guildId))
      .orderBy(desc(guildResources.createdAt));

    return result.map(({ resource, user }) => ({
      ...resource,
      uploader: user,
    }));
  }

  async deleteGuildResource(id: string): Promise<void> {
    await db.delete(guildResources).where(eq(guildResources.id, id));
  }

  async createGuildEvent(guildId: string, organizerId: string, event: InsertGuildEvent): Promise<GuildEvent> {
    const id = randomUUID();
    const newEvent: GuildEvent = {
      ...event,
      id,
      guildId,
      organizerId,
      createdAt: new Date(),
    };
    await db.insert(guildEvents).values(newEvent);
    return newEvent;
  }

  async getGuildEvents(guildId: string): Promise<(GuildEvent & { organizer: User })[]> {
    const result = await db
      .select({
        event: guildEvents,
        user: users,
      })
      .from(guildEvents)
      .innerJoin(users, eq(guildEvents.organizerId, users.id))
      .where(eq(guildEvents.guildId, guildId))
      .orderBy(asc(guildEvents.date));

    return result.map(({ event, user }) => ({
      ...event,
      organizer: user,
    }));
  }

  async deleteGuildEvent(id: string): Promise<void> {
    await db.delete(guildEvents).where(eq(guildEvents.id, id));
  }

  async addGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void> {
    const id = randomUUID();
    await db.insert(guildMessageReactions).values({
      id,
      messageId,
      userId,
      emoji,
      createdAt: new Date(),
    });
  }

  async removeGuildMessageReaction(messageId: string, userId: string, emoji: string): Promise<void> {
    await db.delete(guildMessageReactions).where(
      and(
        eq(guildMessageReactions.messageId, messageId),
        eq(guildMessageReactions.userId, userId),
        eq(guildMessageReactions.emoji, emoji)
      )
    );
  }

  async getGuildMessageReactions(messageId: string): Promise<GuildMessageReaction[]> {
    return await db
      .select()
      .from(guildMessageReactions)
      .where(eq(guildMessageReactions.messageId, messageId));
  }

  async createGuildPoll(guildId: string, creatorId: string, poll: InsertGuildPoll): Promise<GuildPoll> {
    const id = randomUUID();
    const newPoll: GuildPoll = {
      ...poll,
      id,
      guildId,
      creatorId,
      createdAt: new Date(),
      expiresAt: poll.expiresAt ? new Date(poll.expiresAt) : null,
      options: poll.options as any // Cast to any because Drizzle handles JSON
    };
    await db.insert(guildPolls).values(newPoll);
    return newPoll;
  }

  async getGuildPolls(guildId: string): Promise<(GuildPoll & { creator: User, votes: GuildPollVote[] })[]> {
    const polls = await db
      .select()
      .from(guildPolls)
      .where(eq(guildPolls.guildId, guildId))
      .orderBy(desc(guildPolls.createdAt));

    const pollsWithDetails = await Promise.all(polls.map(async (poll) => {
      const [creator] = await db.select().from(users).where(eq(users.id, poll.creatorId));
      const votes = await db.select().from(guildPollVotes).where(eq(guildPollVotes.pollId, poll.id));
      return { ...poll, creator, votes };
    }));

    return pollsWithDetails;
  }

  async voteGuildPoll(pollId: string, userId: string, optionIndex: number): Promise<void> {
    // Check if user already voted
    const [existing] = await db.select().from(guildPollVotes).where(
      and(
        eq(guildPollVotes.pollId, pollId),
        eq(guildPollVotes.userId, userId)
      )
    );

    if (existing) {
      // Update vote
      await db.update(guildPollVotes)
        .set({ optionIndex, createdAt: new Date() })
        .where(eq(guildPollVotes.id, existing.id));
    } else {
      // Create vote
      const id = randomUUID();
      await db.insert(guildPollVotes).values({
        id,
        pollId,
        userId,
        optionIndex,
        createdAt: new Date()
      });
    }
  }

  async deleteGuildPoll(id: string): Promise<void> {
    await db.delete(guildPolls).where(eq(guildPolls.id, id));
    await db.delete(guildPollVotes).where(eq(guildPollVotes.pollId, id));
  }
}

export const storage = new DatabaseStorage();
