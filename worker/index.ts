interface Env {
  // ADMIN_PASSWORD: string;
  SESSION_SECRET: string;
  GITHUB_TOKEN: string;
  // SETUP_SECRET: string;
}

const SESSION_DURATION = 24 * 60 * 60;
const ALLOWED_ORIGINS = ["http://localhost:5173"];
// --
const GITHUB_OWNER = "muhammad-medhat";
const GITHUB_REPO = "business-card-data";
const GITHUB_FILE = "data.json";

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sign(value: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)),
  );
}

async function verifySignature(
  value: string,
  signature: Uint8Array,
  secret: string,
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );

  return crypto.subtle.verify(
    "HMAC",
    key,
    signature as BufferSource,
    new TextEncoder().encode(value),
  );
}

async function createSession(secret: string): Promise<string> {
  const payload = {
    expires: Math.floor(Date.now() / 1000) + SESSION_DURATION,
    nonce: crypto.randomUUID(),
  };

  const encoded = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify(payload)),
  );

  const signature = await sign(encoded, secret);

  return `${encoded}.${base64UrlEncode(signature)}`;
}

async function verifySession(token: string, secret: string): Promise<boolean> {
  try {
    const [payload, signature] = token.split(".");

    if (!payload || !signature) return false;

    const valid = await verifySignature(
      payload,
      base64UrlDecode(signature),
      secret,
    );

    if (!valid) return false;

    const session = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payload)),
    );

    return (
      typeof session.expires === "number" &&
      session.expires > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256,
  );

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function passwordsMatch(
  supplied: string,
  storedHash: string,
  salt: string,
): Promise<boolean> {
  const hash = await hashPassword(supplied, salt);

  if (hash.length !== storedHash.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < hash.length; i++) {
    difference |= hash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }

  return difference === 0;
}

function jsonResponse(
  data: object,
  status = 200,
  headers: HeadersInit = {},
): Response {
  return Response.json(data, { status, headers });
}

function getCookie(request: Request, name: string): string | null {
  const cookies = request.headers.get("Cookie") || "";

  const cookie = cookies
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? cookie.substring(name.length + 1) : null;
}

async function getGitHubData(token: string): Promise<unknown> {
  //....................... for debugging ......................................
  const repoCheck = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "BusinessCardWorker/1.0",
      },
    },
  );

  if (!repoCheck.ok) {
    const details = await repoCheck.text();
    throw new Error(
      `Repository access failed: ${repoCheck.status} - ${details}`,
    );
  }

  console.log("GitHub repository access confirmed!");
  //.............................................................

  const response = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "BusinessCardWorker/1.0",
      },
    },
  );

  if (!response.ok) {
    const errorDetails = await response.text();

    console.error("GitHub API response:", errorDetails);

    throw new Error(`GitHub API error: ${response.status} - ${errorDetails}`);
  }

  const file = (await response.json()) as {
    content: string;
    encoding: string;
  };

  if (file.encoding !== "base64") {
    throw new Error("Unexpected GitHub file encoding");
  }

  const binary = atob(file.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);

  return JSON.parse(json);
}
async function updateGitHubData(token: string, data: unknown): Promise<void> {
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_FILE}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "BusinessCardWorker/1.0",
  };

  // Get the current file SHA
  const fileResponse = await fetch(apiUrl, { headers });

  if (!fileResponse.ok) {
    throw new Error(`GitHub file lookup failed: ${fileResponse.status}`);
  }

  const file = (await fileResponse.json()) as { sha: string };

  // Convert JSON to UTF-8 Base64
  const json = JSON.stringify(data, null, 2);
  const bytes = new TextEncoder().encode(json);

  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  const content = btoa(binary);

  // Update the file on GitHub
  const updateResponse = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: "Update business card data",
      content,
      sha: file.sha,
      branch: "main",
    }),
  });

  if (!updateResponse.ok) {
    const details = await updateResponse.text();
    throw new Error(
      `GitHub update failed: ${updateResponse.status} - ${details}`,
    );
  }
}

const PROFILE_PHOTO_PATH = "images/profile.jpg";

const GITHUB_HEADERS = {
  Authorization: "", // Set dynamically below
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "BusinessCardWorker/1.0",
};

function githubFileUrl(path: string) {
  return `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`;
}

async function uploadGitHubPhoto(
  token: string,
  bytes: Uint8Array,
): Promise<void> {
  const apiUrl = githubFileUrl(PROFILE_PHOTO_PATH);

  const headers = {
    ...GITHUB_HEADERS,
    Authorization: `Bearer ${token}`,
  };

  // Check whether the photo already exists
  const currentResponse = await fetch(apiUrl, { headers });

  let sha: string | undefined;

  if (currentResponse.ok) {
    const currentFile = (await currentResponse.json()) as {
      sha: string;
    };

    sha = currentFile.sha;
  } else if (currentResponse.status !== 404) {
    throw new Error("Could not check existing profile photo");
  }

  // Convert image bytes to Base64
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  const content = btoa(binary);

  // Upload or replace the image
  const response = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: "Update business profile photo",
      content,
      ...(sha ? { sha } : {}),
      branch: "main",
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("GitHub photo upload error:", details);
    throw new Error("GitHub photo upload failed");
  }
}

async function getGitHubPhoto(token: string): Promise<Uint8Array | null> {
  const response = await fetch(githubFileUrl(PROFILE_PHOTO_PATH), {
    headers: {
      ...GITHUB_HEADERS,
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Could not retrieve profile photo");
  }

  const file = (await response.json()) as {
    content: string;
    encoding: string;
  };

  if (file.encoding !== "base64") {
    throw new Error("Unexpected image encoding");
  }

  const binary = atob(file.content.replace(/\s/g, ""));

  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cookieName = "business_card_session";

    if (url.pathname === "/api/health" && request.method === "GET") {
      return jsonResponse({
        success: true,
        message: "Business Card API is running!",
      });
    }
    if (!env.SESSION_SECRET || !env.GITHUB_TOKEN) {
      return jsonResponse(
        { success: false, message: "Server authentication is not configured" },
        500,
      );
    }

    // Serve the profile photo publicly
    if (url.pathname === "/api/profile-photo" && request.method === "GET") {
      if (!env.GITHUB_TOKEN) {
        return new Response("GitHub access is not configured", {
          status: 500,
        });
      }

      try {
        const photo = await getGitHubPhoto(env.GITHUB_TOKEN);

        if (!photo) {
          return new Response("Profile photo not found", {
            status: 404,
          });
        }

        return new Response(photo, {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch (error) {
        console.error("Failed to load profile photo:", error);

        return new Response("Unable to load profile photo", {
          status: 502,
        });
      }
    }

    // Upload or replace the profile photo (admin only)
    if (url.pathname === "/api/profile-photo" && request.method === "POST") {
      // Verify request origin
      if (!ALLOWED_ORIGINS.includes(request.headers.get("Origin") || "")) {
        return jsonResponse({ success: false, message: "Invalid origin" }, 403);
      }

      // Verify admin session
      const token = getCookie(request, cookieName);

      if (!token || !(await verifySession(token, env.SESSION_SECRET))) {
        return jsonResponse({ success: false, message: "Unauthorized" }, 401);
      }

      if (!env.GITHUB_TOKEN) {
        return jsonResponse(
          { success: false, message: "GitHub access is not configured" },
          500,
        );
      }

      try {
        // Check content type
        const contentType = request.headers.get("Content-Type")?.split(";")[0];

        if (contentType !== "image/jpeg") {
          return jsonResponse(
            { success: false, message: "Only JPEG images are supported" },
            400,
          );
        }

        // Read and validate image size
        const bytes = new Uint8Array(await request.arrayBuffer());

        if (bytes.length === 0) {
          return jsonResponse({ success: false, message: "Empty image" }, 400);
        }

        if (bytes.length > 1_000_000) {
          return jsonResponse(
            { success: false, message: "Image must be smaller than 1 MB" },
            413,
          );
        }

        // Verify JPEG file signature
        const isJpeg =
          bytes.length >= 3 &&
          bytes[0] === 0xff &&
          bytes[1] === 0xd8 &&
          bytes[2] === 0xff;

        if (!isJpeg) {
          return jsonResponse(
            { success: false, message: "Invalid JPEG image" },
            400,
          );
        }

        // Upload to the private GitHub repository
        await uploadGitHubPhoto(env.GITHUB_TOKEN, bytes);

        return jsonResponse({
          success: true,
          photoUrl: `${url.origin}/api/profile-photo?v=${Date.now()}`,
        });
      } catch (error) {
        console.error("Failed to upload profile photo:", error);

        return jsonResponse(
          { success: false, message: "Unable to upload profile photo" },
          502,
        );
      }
    }

    // Get public business card data
    if (url.pathname === "/api/data" && request.method === "GET") {
      if (!env.GITHUB_TOKEN) {
        return jsonResponse(
          { success: false, message: "GitHub access is not configured" },
          500,
        );
      }

      try {
        const data = (await getGitHubData(env.GITHUB_TOKEN)) as Record<
          string,
          unknown
        >;

        const { auth, ...publicData } = data;

        return Response.json(publicData, {
          headers: {
            "Cache-Control": "no-store",
          },
        });
      } catch (error) {
        console.error("Failed to load GitHub data:", error);

        return jsonResponse(
          { success: false, message: "Unable to load business card data" },
          502,
        );
      }
    }
    // /---------------------------------------
    // Update business card data (admin only)
    if (url.pathname === "/api/data" && request.method === "PUT") {
      // Verify request origin
      if (!ALLOWED_ORIGINS.includes(request.headers.get("Origin") || "")) {
        return jsonResponse({ success: false, message: "Invalid origin" }, 403);
      }

      // Verify admin session
      const token = getCookie(request, cookieName);

      if (!token || !(await verifySession(token, env.SESSION_SECRET))) {
        return jsonResponse({ success: false, message: "Unauthorized" }, 401);
      }

      try {
        // Limit request size
        const contentLength = Number(
          request.headers.get("Content-Length") || 0,
        );

        if (contentLength > 100_000) {
          return jsonResponse(
            { success: false, message: "Request too large" },
            413,
          );
        }

        const data: unknown = await request.json();

        // Basic data structure validation
        if (typeof data !== "object" || data === null || Array.isArray(data)) {
          return jsonResponse({ success: false, message: "Invalid data" }, 400);
        }

        const card = data as Record<string, unknown>;

        if (
          typeof card.profile !== "object" ||
          card.profile === null ||
          Array.isArray(card.profile) ||
          !Array.isArray(card.links) ||
          typeof card.settings !== "object" ||
          card.settings === null ||
          Array.isArray(card.settings)
        ) {
          return jsonResponse(
            { success: false, message: "Invalid business card structure" },
            400,
          );
        }
        ////////////////////////////////////////////////////////
        // await updateGitHubData(env.GITHUB_TOKEN, data);
        // Load existing data to preserve server-side fields such as auth
        const existingData = (await getGitHubData(env.GITHUB_TOKEN)) as Record<
          string,
          unknown
        >;

        // Update only the business card fields
        const updatedData: Record<string, unknown> = {
          ...existingData,
          profile: card.profile,
          links: card.links,
          settings: card.settings,
        };

        // Update visibility only if it was included in the request
        if (card.visibility !== undefined) {
          updatedData.visibility = card.visibility;
        }

        await updateGitHubData(env.GITHUB_TOKEN, updatedData);
        ////////////////////////////////////////////////////////

        return jsonResponse({
          success: true,
          message: "Business card updated successfully",
        });
      } catch (error) {
        console.error("Failed to update GitHub data:", error);

        return jsonResponse(
          { success: false, message: "Unable to update business card data" },
          502,
        );
      }
    }
    // /---------------------------------------

    if (
      url.pathname === "/api/login" ||
      url.pathname === "/api/logout" ||
      url.pathname === "/api/change-password"
    ) {
      if (!ALLOWED_ORIGINS.includes(request.headers.get("Origin") || "")) {
        return jsonResponse({ success: false, message: "Invalid origin" }, 403);
      }
    }

    // Login
    if (url.pathname === "/api/login" && request.method === "POST") {
      try {
        const body = (await request.json()) as { password?: string };

        if (typeof body.password !== "string" || body.password.length > 256) {
          return jsonResponse(
            { success: false, message: "Incorrect password" },
            401,
          );
        }

        const data = (await getGitHubData(env.GITHUB_TOKEN)) as Record<
          string,
          unknown
        >;

        const auth = data.auth as Record<string, unknown> | undefined;

        if (
          !auth ||
          typeof auth.passwordHash !== "string" ||
          typeof auth.passwordSalt !== "string" ||
          !(await passwordsMatch(
            body.password,
            auth.passwordHash,
            auth.passwordSalt,
          ))
        ) {
          return jsonResponse(
            { success: false, message: "Incorrect password" },
            401,
          );
        }

        const token = await createSession(env.SESSION_SECRET);

        return jsonResponse(
          { success: true, message: "Login successful" },
          200,
          {
            "Set-Cookie": `${cookieName}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`,
            "Cache-Control": "no-store",
          },
        );
      } catch (error) {
        console.error("Login failed:", error);

        return jsonResponse(
          { success: false, message: "Unable to process login" },
          500,
        );
      }
    }
    //End Login
    // Initial password setup
    if (url.pathname === "/api/setup-password" && request.method === "POST") {
      if (!ALLOWED_ORIGINS.includes(request.headers.get("Origin") || "")) {
        return jsonResponse({ success: false, message: "Invalid origin" }, 403);
      }

      try {
        const body = (await request.json()) as {
          secret?: string;
          password?: string;
        };

        if (body.secret !== env.SETUP_SECRET) {
          return jsonResponse({ success: false, message: "Unauthorized" }, 401);
        }

        if (
          typeof body.password !== "string" ||
          body.password.length < 4 ||
          body.password.length > 256
        ) {
          return jsonResponse(
            { success: false, message: "Password must be 12–256 characters" },
            400,
          );
        }

        const data = (await getGitHubData(env.GITHUB_TOKEN)) as Record<
          string,
          unknown
        >;

        const auth = data.auth as Record<string, unknown>;

        if (auth.passwordHash) {
          return jsonResponse(
            { success: false, message: "Password already configured" },
            409,
          );
        }

        const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");

        auth.passwordSalt = salt;
        auth.passwordHash = await hashPassword(body.password, salt);

        await updateGitHubData(env.GITHUB_TOKEN, data);

        return jsonResponse({ success: true, message: "Password configured" });
      } catch (error) {
        console.error("Password setup failed:", error);
        return jsonResponse(
          { success: false, message: "Password setup failed" },
          500,
        );
      }
    }
    // End Initial password setup
    // Change password
    if (url.pathname === "/api/change-password" && request.method === "POST") {
      const token = getCookie(request, cookieName);

      if (!token || !(await verifySession(token, env.SESSION_SECRET))) {
        return jsonResponse({ success: false, message: "Unauthorized" }, 401);
      }

      try {
        const body = (await request.json()) as {
          currentPassword?: string;
          newPassword?: string;
        };

        if (
          typeof body.currentPassword !== "string" ||
          typeof body.newPassword !== "string" ||
          body.newPassword.length < 4 ||
          body.newPassword.length > 256
        ) {
          return jsonResponse(
            {
              success: false,
              message: "New password must be 12–256 characters",
            },
            400,
          );
        }

        const data = (await getGitHubData(env.GITHUB_TOKEN)) as Record<
          string,
          unknown
        >;

        const auth = data.auth as Record<string, unknown>;

        if (
          typeof auth.passwordHash !== "string" ||
          typeof auth.passwordSalt !== "string" ||
          !(await passwordsMatch(
            body.currentPassword,
            auth.passwordHash,
            auth.passwordSalt,
          ))
        ) {
          return jsonResponse(
            { success: false, message: "Current password is incorrect" },
            401,
          );
        }

        const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");

        auth.passwordSalt = salt;
        auth.passwordHash = await hashPassword(body.newPassword, salt);

        await updateGitHubData(env.GITHUB_TOKEN, data);

        return jsonResponse({
          success: true,
          message: "Password changed successfully",
        });
      } catch (error) {
        console.error("Password change failed:", error);

        return jsonResponse(
          { success: false, message: "Unable to change password" },
          500,
        );
      }
    }

    // Logout
    if (url.pathname === "/api/logout" && request.method === "POST") {
      return jsonResponse({ success: true, message: "Logged out" }, 200, {
        "Set-Cookie": `${cookieName}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
        "Cache-Control": "no-store",
      });
    }

    // Check session
    if (url.pathname === "/api/session" && request.method === "GET") {
      const token = getCookie(request, cookieName);

      const authenticated = token
        ? await verifySession(token, env.SESSION_SECRET)
        : false;

      return jsonResponse({ authenticated }, 200, {
        "Cache-Control": "no-store",
      });
    }

    if (url.pathname.startsWith("/api/")) {
      return jsonResponse(
        { success: false, message: "API endpoint not found" },
        404,
      );
    }

    return new Response("Not found", { status: 404 });
  },
};
