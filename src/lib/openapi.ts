import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/lib/constants";
import { AGENT_ROLES } from "@/lib/roles";

const statusTransitionDescription =
  "Status changes are enforced by the status endpoint, including valid transitions and the resolution-note requirement.";

export const OPENAPI_SPEC = {
  openapi: "3.0.3",
  info: {
    title: "SupportDesk API",
    version: "1.0.0",
    description:
      "REST API for the ticket dashboard. The app uses session cookies for auth and a tenant-scoped multi-tenant model.",
  },
  servers: [{ url: "/api" }],
  tags: [
    { name: "auth" },
    { name: "tenants" },
    { name: "agents" },
    { name: "tickets" },
    { name: "categories" },
  ],
  components: {
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "session_token",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string" },
          details: {},
        },
      },
      TenantDTO: {
        type: "object",
        required: ["id", "name"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
      },
      AgentSummary: {
        type: "object",
        required: ["id", "name", "email"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          email: { type: "string" },
        },
      },
      AgentDTO: {
        allOf: [
          { $ref: "#/components/schemas/AgentSummary" },
          {
            type: "object",
            required: ["role", "createdAt", "updatedAt"],
            properties: {
              role: { type: "string", enum: AGENT_ROLES },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
          },
        ],
      },
      SessionUserDTO: {
        type: "object",
        required: ["id", "name", "email", "role", "tenantId", "tenantName"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          email: { type: "string" },
          role: { type: "string", enum: AGENT_ROLES },
          tenantId: { type: ["integer", "null"] },
          tenantName: { type: ["string", "null"] },
        },
      },
      LoginUserDTO: {
        type: "object",
        required: ["id", "name", "email", "role", "tenantName"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          email: { type: "string" },
          role: { type: "string", enum: AGENT_ROLES },
          tenantName: { type: ["string", "null"] },
        },
      },
      CommentDTO: {
        type: "object",
        required: [
          "id",
          "ticketId",
          "body",
          "isResolutionNote",
          "createdAt",
          "author",
        ],
        properties: {
          id: { type: "integer" },
          ticketId: { type: "integer" },
          body: { type: "string" },
          isResolutionNote: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          author: {
            anyOf: [
              { $ref: "#/components/schemas/AgentSummary" },
              { type: "null" },
            ],
          },
        },
      },
      TicketListItemDTO: {
        type: "object",
        required: [
          "id",
          "title",
          "description",
          "status",
          "priority",
          "category",
          "requesterId",
          "assigneeId",
          "createdAt",
          "updatedAt",
          "tags",
          "requester",
          "assignee",
          "commentCount",
        ],
        properties: {
          id: { type: "integer" },
          title: { type: "string" },
          description: { type: "string" },
          status: { type: "string", enum: TICKET_STATUSES },
          priority: { type: "string", enum: TICKET_PRIORITIES },
          category: { type: "string", enum: TICKET_CATEGORIES },
          requesterId: { type: "integer" },
          assigneeId: { type: ["integer", "null"] },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          tags: { type: "array", items: { type: "string" } },
          requester: { $ref: "#/components/schemas/AgentSummary" },
          assignee: {
            anyOf: [
              { $ref: "#/components/schemas/AgentSummary" },
              { type: "null" },
            ],
          },
          commentCount: { type: "integer" },
          suggestedForMe: { type: "boolean" },
        },
      },
      TicketDetailDTO: {
        allOf: [
          { $ref: "#/components/schemas/TicketListItemDTO" },
          {
            type: "object",
            required: ["comments"],
            properties: {
              comments: {
                type: "array",
                items: { $ref: "#/components/schemas/CommentDTO" },
              },
            },
          },
        ],
      },
      RelatedTicketDTO: {
        type: "object",
        required: [
          "id",
          "title",
          "status",
          "priority",
          "category",
          "createdAt",
          "sameCategory",
          "tagOverlapRatio",
          "score",
          "solution",
          "solutionAuthorId",
        ],
        properties: {
          id: { type: "integer" },
          title: { type: "string" },
          status: { type: "string", enum: TICKET_STATUSES },
          priority: { type: "string", enum: TICKET_PRIORITIES },
          category: { type: "string", enum: TICKET_CATEGORIES },
          createdAt: { type: "string", format: "date-time" },
          sameCategory: { type: "boolean" },
          tagOverlapRatio: { type: "number" },
          score: { type: "number" },
          solution: { type: ["string", "null"] },
          solutionAuthorId: { type: ["integer", "null"] },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["agentId"],
        properties: {
          agentId: { type: "integer", minimum: 1 },
        },
      },
      TicketStatusTransitionsDTO: {
        type: "object",
        required: ["ticketId", "status", "assigneeId", "validNextStatuses"],
        properties: {
          ticketId: { type: "integer" },
          status: { type: "string", enum: TICKET_STATUSES },
          assigneeId: { type: ["integer", "null"] },
          validNextStatuses: {
            type: "array",
            items: { type: "string", enum: TICKET_STATUSES },
          },
        },
      },
    },
  },
  paths: {
    "/auth/users": {
      get: {
        tags: ["auth"],
        summary: "List demo login users",
        responses: {
          200: {
            description: "Demo login options",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/LoginUserDTO" },
                },
              },
            },
          },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["auth"],
        summary: "Log in as a demo user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
            },
          },
        },
        responses: {
          200: {
            description: "Signed-in session user",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SessionUserDTO" },
              },
            },
          },
          401: {
            description: "Unknown user or unauthenticated",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["auth"],
        summary: "Clear the session cookie",
        responses: {
          204: { description: "Logged out" },
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["auth"],
        summary: "Get the current session user",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Current session user",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SessionUserDTO" },
              },
            },
          },
          401: {
            description: "Not signed in",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/tenants": {
      get: {
        tags: ["tenants"],
        summary: "List visible tenants",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Visible tenants",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/TenantDTO" },
                },
              },
            },
          },
        },
      },
    },
    "/agents": {
      get: {
        tags: ["agents"],
        summary: "List agents in the current tenant",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Agent list",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/AgentDTO" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["agents"],
        summary: "Create an agent",
        security: [{ sessionCookie: [] }],
        responses: {
          201: {
            description: "Created agent",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AgentDTO" },
              },
            },
          },
        },
      },
    },
    "/agents/{id}": {
      get: {
        tags: ["agents"],
        summary: "Get an agent",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Agent details",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AgentDTO" },
              },
            },
          },
        },
      },
      put: {
        tags: ["agents"],
        summary: "Update an agent",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Updated agent",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AgentDTO" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["agents"],
        summary: "Delete an agent",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          204: { description: "Deleted" },
        },
      },
    },
    "/categories": {
      get: {
        tags: ["categories"],
        summary: "List ticket categories",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Categories and labels",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["value", "label"],
                    properties: {
                      value: { type: "string", enum: TICKET_CATEGORIES },
                      label: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/tickets": {
      get: {
        tags: ["tickets"],
        summary: "List tickets for the current tenant",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: TICKET_STATUSES },
          },
          {
            name: "priority",
            in: "query",
            schema: { type: "string", enum: TICKET_PRIORITIES },
          },
          {
            name: "category",
            in: "query",
            schema: { type: "string", enum: TICKET_CATEGORIES },
          },
        ],
        responses: {
          200: {
            description: "Ticket list",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/TicketListItemDTO" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["tickets"],
        summary: "Create a ticket",
        security: [{ sessionCookie: [] }],
        responses: {
          201: {
            description: "Created ticket",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TicketDetailDTO" },
              },
            },
          },
        },
      },
    },
    "/tickets/{id}": {
      get: {
        tags: ["tickets"],
        summary: "Get a ticket",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Ticket detail",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TicketDetailDTO" },
              },
            },
          },
        },
      },
      put: {
        tags: ["tickets"],
        summary: "Update a ticket",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Updated ticket",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TicketDetailDTO" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["tickets"],
        summary: "Delete a ticket",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          204: { description: "Deleted" },
        },
      },
    },
    "/tickets/{id}/status": {
      get: {
        tags: ["tickets"],
        summary: "Inspect status transitions",
        description: statusTransitionDescription,
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Current status and valid next statuses",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/TicketStatusTransitionsDTO",
                },
              },
            },
          },
        },
      },
      patch: {
        tags: ["tickets"],
        summary: "Move a ticket through the workflow",
        description: statusTransitionDescription,
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Updated ticket",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TicketDetailDTO" },
              },
            },
          },
        },
      },
    },
    "/tickets/{id}/comments": {
      get: {
        tags: ["tickets"],
        summary: "List comments for a ticket",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Comments",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/CommentDTO" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["tickets"],
        summary: "Add a comment",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          201: {
            description: "Created comment",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CommentDTO" },
              },
            },
          },
        },
      },
    },
    "/tickets/{id}/related": {
      get: {
        tags: ["tickets"],
        summary: "Find related tickets",
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
          {
            name: "n",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 10 },
          },
        ],
        responses: {
          200: {
            description: "Related ticket matches",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/RelatedTicketDTO" },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;
