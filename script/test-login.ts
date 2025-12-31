
import { apiRequest } from "../client/src/lib/queryClient";
// I can't import client code easily in node script without some setup.
// I'll use fetch directly.

async function testLogin() {
  const baseUrl = "http://localhost:5000";
  const username = "testuser_" + Date.now();
  const password = "password123";

  console.log("Registering...");
  const regRes = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, role: "Student" }),
  });

  if (!regRes.ok) {
    console.error("Registration failed:", await regRes.text());
    return;
  }
  console.log("Registration success");

  // We need to handle cookies manually in node-fetch or similar if we want to test session persistence across requests.
  // But wait, I can't easily test browser behavior (cookies) from a simple node script without a cookie jar.
  // However, the registration response should set a cookie.
  
  const cookie = regRes.headers.get("set-cookie");
  console.log("Cookie from register:", cookie);

  if (!cookie) {
    console.error("No cookie received!");
  }

  console.log("Logging out...");
  await fetch(`${baseUrl}/api/logout`, {
    method: "POST",
    headers: { 
      "Cookie": cookie || ""
    }
  });

  console.log("Logging in...");
  const loginRes = await fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!loginRes.ok) {
    console.error("Login failed:", await loginRes.text());
    return;
  }
  
  const loginCookie = loginRes.headers.get("set-cookie");
  console.log("Cookie from login:", loginCookie);

  console.log("Checking /api/user...");
  const userRes = await fetch(`${baseUrl}/api/user`, {
    headers: {
      "Cookie": loginCookie || cookie || ""
    }
  });

  if (userRes.status === 200) {
    console.log("User check success:", await userRes.json());
  } else {
    console.error("User check failed:", userRes.status, await userRes.text());
  }
}

testLogin();
