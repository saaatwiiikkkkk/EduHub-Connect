import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const cloneRequests = sqliteTable("clone_requests", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  requesterId: text("requester_id").notNull(),
  ownerId: text("owner_id").notNull(),
  status: text("status").default("pending"), // 'pending', 'accepted', 'rejected'
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertCloneRequestSchema = createInsertSchema(cloneRequests).pick({
  projectId: true,
  ownerId: true,
});

export type CloneRequest = typeof cloneRequests.$inferSelect;
export type InsertCloneRequest = z.infer<typeof insertCloneRequestSchema>;

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").default("Student"),
  bio: text("bio"),
  avatar: text("avatar"),
  name: text("name"),
  location: text("location"),
  instagram: text("instagram"),
  linkedin: text("linkedin"),
  github: text("github"),
  points: integer("points").default(0),
  badges: text("badges", { mode: "json" }).default("[]"), // Stored as JSON string
});

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  content: text("content").notNull(),
  image: text("image"),
  likes: integer("likes").default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const postReactions = sqliteTable("post_reactions", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull(),
  userId: text("user_id").notNull(),
  type: text("type").notNull(), // 'like', 'love', 'laugh', 'sad', 'angry'
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const comments = sqliteTable("comments", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull(),
  userId: text("user_id").notNull(),
  content: text("content").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const stories = sqliteTable("stories", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  content: text("content"),
  mediaUrl: text("media_url"),
  type: text("type").default("image"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
});

export const projectCollaborators = sqliteTable("project_collaborators", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  userId: text("user_id").notNull(),
  status: text("status").default("pending"), // 'pending', 'accepted'
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  code: text("code").default(""),
  language: text("language").default("javascript"),
  stars: integer("stars").default(0),
  isPublic: integer("is_public", { mode: "boolean" }).default(true),
  forkedFrom: text("forked_from"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  lastUpdatedBy: text("last_updated_by"),
});

export const skills = sqliteTable("skills", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  subject: text("subject").notNull(),
  score: integer("score").notNull(),
  fullMark: integer("full_mark").default(150),
});

export const follows = sqliteTable("follows", {
  id: text("id").primaryKey(),
  followerId: text("follower_id").notNull(),
  followingId: text("following_id").notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(), // Recipient
  type: text("type").notNull(), // 'follow', 'post', 'like', 'comment'
  message: text("message").notNull(),
  read: integer("read", { mode: "boolean" }).default(false),
  relatedId: text("related_id"), // ID of the user/post triggering the notification
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  senderId: text("sender_id").notNull(),
  receiverId: text("receiver_id").notNull(),
  content: text("content").notNull(),
  read: integer("read", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  editedAt: integer("edited_at", { mode: "timestamp" }),
  attachments: text("attachments", { mode: "json" }).$type<{ url: string, type: string, name: string }[]>(),
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  content: true,
  receiverId: true,
  attachments: true,
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  bio: true,
  avatar: true,
  name: true,
  location: true,
  instagram: true,
  linkedin: true,
  github: true,
});

export const insertPostSchema = createInsertSchema(posts).pick({
  content: true,
  image: true,
});

export const insertCommentSchema = createInsertSchema(comments).pick({
  content: true,
  postId: true,
});

export const insertStorySchema = createInsertSchema(stories).pick({
  content: true,
  mediaUrl: true,
  type: true,
});

export const insertProjectSchema = createInsertSchema(projects).pick({
  name: true,
  description: true,
  code: true,
  language: true,
  isPublic: true,
});

export const insertSkillSchema = createInsertSchema(skills).pick({
  subject: true,
  score: true,
  fullMark: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;

export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;

export type PostReaction = typeof postReactions.$inferSelect;

export type InsertStory = z.infer<typeof insertStorySchema>;
export type Story = typeof stories.$inferSelect;

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

export type InsertSkill = z.infer<typeof insertSkillSchema>;
export type Skill = typeof skills.$inferSelect;

export type Follow = typeof follows.$inferSelect;

export type Notification = typeof notifications.$inferSelect;

export const resources = sqliteTable("resources", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  link: text("link").notNull(),
  type: text("type").notNull(), // 'video', 'article', 'book', 'course', 'other'
  subject: text("subject").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertResourceSchema = createInsertSchema(resources).pick({
  title: true,
  description: true,
  link: true,
  type: true,
  subject: true,
});

export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  organizerId: text("organizer_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  location: text("location").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertEventSchema = createInsertSchema(events, {
  date: z.coerce.date(),
}).pick({
  title: true,
  description: true,
  date: true,
  location: true,
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

export const guilds = sqliteTable("guilds", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  hostId: text("host_id").notNull(),
  shareCode: text("share_code").notNull().unique(),
  isChatEnabled: integer("is_chat_enabled", { mode: "boolean" }).default(true),
  isPrivate: integer("is_private", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertGuildSchema = createInsertSchema(guilds).pick({
  name: true,
  description: true,
  isPrivate: true,
});

export type Guild = typeof guilds.$inferSelect;
export type InsertGuild = z.infer<typeof insertGuildSchema>;

export const guildMembers = sqliteTable("guild_members", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  role: text("role").default("member"), // 'host', 'co-host', 'member'
  status: text("status").default("active"), // 'active', 'pending'
  joinedAt: integer("joined_at", { mode: "timestamp" }).notNull(),
});

export type GuildMember = typeof guildMembers.$inferSelect;

export const guildAnnouncements = sqliteTable("guild_announcements", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  authorId: text("author_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  isPinned: integer("is_pinned", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertGuildAnnouncementSchema = createInsertSchema(guildAnnouncements).pick({
  title: true,
  content: true,
});

export type GuildAnnouncement = typeof guildAnnouncements.$inferSelect;
export type InsertGuildAnnouncement = z.infer<typeof insertGuildAnnouncementSchema>;

export const guildMessages = sqliteTable("guild_messages", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  senderId: text("sender_id").notNull(),
  content: text("content").notNull(),
  attachmentUrl: text("attachment_url"),
  replyToId: text("reply_to_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }),
});

export const insertGuildMessageSchema = createInsertSchema(guildMessages).pick({
  content: true,
  attachmentUrl: true,
  replyToId: true,
});

export type GuildMessage = typeof guildMessages.$inferSelect;
export type InsertGuildMessage = z.infer<typeof insertGuildMessageSchema>;

export const guildResources = sqliteTable("guild_resources", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  link: text("link").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertGuildResourceSchema = createInsertSchema(guildResources).pick({
  title: true,
  description: true,
  link: true,
});

export type GuildResource = typeof guildResources.$inferSelect;
export type InsertGuildResource = z.infer<typeof insertGuildResourceSchema>;

export const guildEvents = sqliteTable("guild_events", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  organizerId: text("organizer_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  location: text("location").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertGuildEventSchema = createInsertSchema(guildEvents, {
  date: z.coerce.date(),
}).pick({
  title: true,
  description: true,
  date: true,
  location: true,
});

export type GuildEvent = typeof guildEvents.$inferSelect;
export type InsertGuildEvent = z.infer<typeof insertGuildEventSchema>;

export const guildMessageReactions = sqliteTable("guild_message_reactions", {
  id: text("id").primaryKey(),
  messageId: text("message_id").notNull(),
  userId: text("user_id").notNull(),
  emoji: text("emoji").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export type GuildMessageReaction = typeof guildMessageReactions.$inferSelect;

export const guildPolls = sqliteTable("guild_polls", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  creatorId: text("creator_id").notNull(),
  question: text("question").notNull(),
  options: text("options", { mode: "json" }).notNull(), // Array of strings
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }),
});

export const insertGuildPollSchema = createInsertSchema(guildPolls, {
  expiresAt: z.coerce.date().optional(),
}).pick({
  question: true,
  options: true,
  expiresAt: true,
});

export type GuildPoll = typeof guildPolls.$inferSelect;
export type InsertGuildPoll = z.infer<typeof insertGuildPollSchema>;

export const guildPollVotes = sqliteTable("guild_poll_votes", {
  id: text("id").primaryKey(),
  pollId: text("poll_id").notNull(),
  userId: text("user_id").notNull(),
  optionIndex: integer("option_index").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const insertGuildPollVoteSchema = createInsertSchema(guildPollVotes).pick({
  optionIndex: true,
});

export type GuildPollVote = typeof guildPollVotes.$inferSelect;
export type InsertGuildPollVote = z.infer<typeof insertGuildPollVoteSchema>;


