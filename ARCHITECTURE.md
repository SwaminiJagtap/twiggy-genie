\# Twiggy Genie – System Architecture



\## 1. Overview



Twiggy Genie is an AI-powered food ordering application that allows users to discover restaurants, browse menus, manage carts, and place orders through a conversational AI assistant.



The application uses Google Gemini for natural language interaction and the Model Context Protocol (MCP) to expose food-ordering capabilities as tools.



\## 2. Technology Stack



| Component | Technology |

|---|---|

| Frontend | React, TypeScript, Vite |

| Backend | Node.js, Express, TypeScript |

| Database | Supabase |

| AI Model | Google Gemini |

| AI Tool Integration | Model Context Protocol |

| Authentication | JWT, bcrypt |

| Validation | Zod |

| Frontend Hosting | Vercel |

| Backend Hosting | Render |



\## 3. High-Level Architecture



```text

&#x20;                USER

&#x20;                  |

&#x20;                  v

&#x20;         React Frontend (Vite)

&#x20;                  |

&#x20;                  v

&#x20;         Express Backend API

&#x20;                  |

&#x20;         +--------+---------+

&#x20;         |                  |

&#x20;         v                  v

&#x20;    Gemini AI           Supabase

&#x20;         |

&#x20;         v

&#x20;     MCP Client

&#x20;         |

&#x20;         v

&#x20;      MCP Server

&#x20;         |

&#x20;         v

&#x20;    11 Food Ordering Tools

&#x20;         |

&#x20;         v

&#x20;      Supabase

```



\## 4. Main Components



\### Frontend



The React frontend provides:



\- User registration and login.

\- Conversational Genie AI interface.

\- Restaurant discovery.

\- Menu browsing.

\- Cart management.

\- My Orders page.

\- Profile and settings.



\### Backend



The Express and TypeScript backend handles:



\- API requests from the frontend.

\- Authentication and authorization.

\- Gemini AI integration.

\- MCP client and server communication.

\- Food ordering operations.

\- Database interactions.



\### AI Integration



Google Gemini processes natural language requests from users.



The backend connects to the MCP server and makes its available tools accessible to the AI assistant.



The assistant can select relevant tools based on the user's request and return conversational responses.



\### MCP Server



The MCP server exposes 11 food-ordering tools:



1\. `search\_restaurants`

2\. `get\_menu`

3\. `add\_to\_cart`

4\. `view\_cart`

5\. `update\_cart\_quantity`

6\. `remove\_from\_cart`

7\. `clear\_cart`

8\. `preview\_order`

9\. `place\_order`

10\. `track\_order`

11\. `cancel\_order`



These tools allow compatible AI clients to interact with food-ordering functionality through MCP.



\### Database



Supabase stores application data, including:



\- User information.

\- Restaurants.

\- Dishes and menus.

\- Shopping carts.

\- Orders.

\- Delivery information.



\## 5. Order Workflow



1\. The user requests food recommendations through Genie AI.

2\. Gemini interprets the request.

3\. The assistant uses the restaurant search tool.

4\. The user selects a restaurant.

5\. The assistant retrieves the restaurant menu.

6\. The user adds dishes to the cart.

7\. The assistant previews the order.

8\. The user explicitly confirms the order.

9\. The order is placed and stored in Supabase.

10\. The user can track or cancel an eligible order.



\## 6. MCP Communication



Twiggy Genie exposes its MCP server through a Streamable HTTP endpoint.



Production endpoint:



`https://twiggy-genie-3ct8.onrender.com/mcp`



The MCP server supports tool discovery and execution through the Model Context Protocol.



\## 7. Deployment Architecture



\- React frontend is deployed on Vercel.

\- Express backend and MCP endpoint are deployed on Render.

\- Supabase provides database services.

\- Google Gemini provides AI capabilities.



\## 8. Security



\- JWT-based authentication.

\- Password hashing with bcrypt.

\- Environment variables for sensitive configuration.

\- Secret credentials are excluded from Git.

\- Input validation using Zod.



\---



\*\*Project:\*\* Twiggy Genie  

\*\*Developer:\*\* Swamini Jagtap



