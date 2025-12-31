
import { db } from "../server/db";
import { projects, projectCollaborators, notifications } from "../shared/schema";
import { eq } from "drizzle-orm";

async function resetProjects() {
  console.log("Resetting projects and collaborations...");
  await db.delete(projectCollaborators);
  await db.delete(projects);
  
  // Also clear collaboration notifications
  console.log("Clearing collaboration notifications...");
  await db.delete(notifications).where(eq(notifications.type, "collaboration_request"));
  
  console.log("Done!");
  process.exit(0);
}

resetProjects();
