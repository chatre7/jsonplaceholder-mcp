#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const API_BASE = "https://jsonplaceholder.typicode.com";

interface Post {
  userId: number;
  id: number;
  title: string;
  body: string;
}

interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  address: {
    street: string;
    suite: string;
    city: string;
    zipcode: string;
    geo: {
      lat: string;
      lng: string;
    };
  };
  phone: string;
  website: string;
  company: {
    name: string;
    catchPhrase: string;
    bs: string;
  };
}

interface Comment {
  postId: number;
  id: number;
  name: string;
  email: string;
  body: string;
}

interface Todo {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
}

// Helper function to make API requests
async function fetchJSON<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, options);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

// Create server instance
const server = new Server(
  {
    name: "jsonplaceholder-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_posts",
        description:
          "Get posts from JSONPlaceholder. Can retrieve all posts, a specific post by ID, or filter by user ID.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Optional post ID to retrieve a specific post",
            },
            userId: {
              type: "number",
              description: "Optional user ID to filter posts by user",
            },
          },
        },
      },
      {
        name: "get_users",
        description:
          "Get users from JSONPlaceholder. Can retrieve all users or a specific user by ID.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Optional user ID to retrieve a specific user",
            },
          },
        },
      },
      {
        name: "get_comments",
        description:
          "Get comments from JSONPlaceholder. Can retrieve all comments, a specific comment by ID, or comments for a specific post.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Optional comment ID to retrieve a specific comment",
            },
            postId: {
              type: "number",
              description: "Optional post ID to retrieve comments for a specific post",
            },
          },
        },
      },
      {
        name: "get_todos",
        description:
          "Get todos from JSONPlaceholder. Can retrieve all todos, a specific todo by ID, or filter by user ID.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Optional todo ID to retrieve a specific todo",
            },
            userId: {
              type: "number",
              description: "Optional user ID to retrieve todos for a specific user",
            },
          },
        },
      },
      {
        name: "create_post",
        description:
          "Create a new post on JSONPlaceholder. Note: This won't actually be saved to the server, but will simulate the creation.",
        inputSchema: {
          type: "object",
          properties: {
            userId: {
              type: "number",
              description: "The user ID who creates the post",
            },
            title: {
              type: "string",
              description: "The title of the post",
            },
            body: {
              type: "string",
              description: "The body content of the post",
            },
          },
          required: ["userId", "title", "body"],
        },
      },
      {
        name: "update_post",
        description:
          "Update an existing post on JSONPlaceholder. Note: This won't actually update the server, but will simulate the update.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "The ID of the post to update",
            },
            userId: {
              type: "number",
              description: "The user ID",
            },
            title: {
              type: "string",
              description: "The new title of the post",
            },
            body: {
              type: "string",
              description: "The new body content of the post",
            },
          },
          required: ["id"],
        },
      },
      {
        name: "delete_post",
        description:
          "Delete a post on JSONPlaceholder. Note: This won't actually delete from the server, but will simulate the deletion.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "The ID of the post to delete",
            },
          },
          required: ["id"],
        },
      },
    ],
  };
});

// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "jsonplaceholder://api-info",
        name: "JSONPlaceholder API Information",
        description: "Information about the JSONPlaceholder API",
        mimeType: "text/plain",
      },
    ],
  };
});

// Read resource handler
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri === "jsonplaceholder://api-info") {
    return {
      contents: [
        {
          uri: request.params.uri,
          mimeType: "text/plain",
          text: `JSONPlaceholder API Information

Base URL: ${API_BASE}

Available Endpoints:
- /posts - 100 posts
- /comments - 500 comments
- /albums - 100 albums
- /photos - 5000 photos
- /todos - 200 todos
- /users - 10 users

All endpoints support:
- GET (retrieve)
- POST (create)
- PUT/PATCH (update)
- DELETE (delete)

Note: JSONPlaceholder is a fake REST API for testing and prototyping.
Changes made via POST, PUT, PATCH, or DELETE are faked and won't persist.
`,
        },
      ],
    };
  }

  throw new Error(`Unknown resource: ${request.params.uri}`);
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    switch (request.params.name) {
      case "get_posts": {
        const args = request.params.arguments as { id?: number; userId?: number };
        let endpoint = "/posts";

        if (args.id) {
          endpoint = `/posts/${args.id}`;
        } else if (args.userId) {
          endpoint = `/posts?userId=${args.userId}`;
        }

        const data = await fetchJSON<Post | Post[]>(endpoint);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_users": {
        const args = request.params.arguments as { id?: number };
        const endpoint = args.id ? `/users/${args.id}` : "/users";
        const data = await fetchJSON<User | User[]>(endpoint);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_comments": {
        const args = request.params.arguments as { id?: number; postId?: number };
        let endpoint = "/comments";

        if (args.id) {
          endpoint = `/comments/${args.id}`;
        } else if (args.postId) {
          endpoint = `/posts/${args.postId}/comments`;
        }

        const data = await fetchJSON<Comment | Comment[]>(endpoint);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_todos": {
        const args = request.params.arguments as { id?: number; userId?: number };
        let endpoint = "/todos";

        if (args.id) {
          endpoint = `/todos/${args.id}`;
        } else if (args.userId) {
          endpoint = `/todos?userId=${args.userId}`;
        }

        const data = await fetchJSON<Todo | Todo[]>(endpoint);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "create_post": {
        const args = request.params.arguments as { userId: number; title: string; body: string };
        const data = await fetchJSON<Post>("/posts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: args.userId,
            title: args.title,
            body: args.body,
          }),
        });

        return {
          content: [
            {
              type: "text",
              text: `Post created successfully:\n${JSON.stringify(data, null, 2)}`,
            },
          ],
        };
      }

      case "update_post": {
        const args = request.params.arguments as {
          id: number;
          userId?: number;
          title?: string;
          body?: string;
        };
        const updateData: Partial<Post> = {};
        if (args.userId !== undefined) updateData.userId = args.userId;
        if (args.title !== undefined) updateData.title = args.title;
        if (args.body !== undefined) updateData.body = args.body;

        const data = await fetchJSON<Post>(`/posts/${args.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updateData),
        });

        return {
          content: [
            {
              type: "text",
              text: `Post updated successfully:\n${JSON.stringify(data, null, 2)}`,
            },
          ],
        };
      }

      case "delete_post": {
        const args = request.params.arguments as { id: number };
        await fetchJSON(`/posts/${args.id}`, {
          method: "DELETE",
        });

        return {
          content: [
            {
              type: "text",
              text: `Post ${args.id} deleted successfully`,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${request.params.name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("JSONPlaceholder MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
