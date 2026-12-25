
import { Router, Request, Response } from "express";
import { randomUUID } from "crypto";
import { z } from "zod";

import { authenticateToken } from "../middleware/authMiddleware.js";
import { runGenieChat } from "../services/geminiService.js";
import { supabase } from "../config/supabase.js";

const router = Router();

type AuthRequest = Request & {
  userId?: string;
};

const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  sessionId: z.string().uuid(),
  history: z.array(
    z.object({
      role: z.enum(["user", "model"]),
      text: z.string().max(4000)
    })
  ).max(12).optional().default([])
});

function getUserId(req: Request): string | null {
  return (req as AuthRequest).userId || null;
}

// CREATE A NEW CONVERSATION
router.post(
  "/conversations",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      const sessionId = randomUUID();

      const { data, error } = await supabase
        .from("chat_conversations")
        .insert({
          user_id: userId,
          session_id: sessionId,
          title: "New Chat"
        })
        .select("id, session_id, title, created_at, updated_at")
        .single();

      if (error) throw error;

      return res.status(201).json({
        success: true,
        conversation: data
      });
    } catch (error) {
      console.error("Create conversation error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create a new conversation."
      });
    }
  }
);

// GET ALL CONVERSATIONS
router.get(
  "/conversations",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      const { data, error } = await supabase
        .from("chat_conversations")
        .select("id, session_id, title, created_at, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      return res.status(200).json({
        success: true,
        conversations: data || []
      });
    } catch (error) {
      console.error("Get conversations error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load chat history."
      });
    }
  }
);


// DELETE ONE CONVERSATION
router.delete(
  "/conversations/:id",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      const conversationId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      // Verify that this conversation belongs to the logged-in user.
      const { data: conversation, error: findError } = await supabase
        .from("chat_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle();

      if (findError) throw findError;

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      // Delete all messages in this conversation first.
      const { error: messagesError } = await supabase
        .from("chat_messages")
        .delete()
        .eq("conversation_id", conversationId)
        .eq("user_id", userId);

      if (messagesError) throw messagesError;

      // Delete the conversation.
      const { error: deleteError } = await supabase
        .from("chat_conversations")
        .delete()
        .eq("id", conversationId)
        .eq("user_id", userId);

      if (deleteError) throw deleteError;

      return res.status(200).json({
        success: true,
        message: "Conversation deleted successfully."
      });
    } catch (error) {
      console.error("Delete conversation error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete conversation."
      });
    }
  }
);

// DELETE ALL CONVERSATIONS
router.delete(
  "/conversations",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      // Get only this user's conversations.
      const { data: conversations, error: findError } = await supabase
        .from("chat_conversations")
        .select("id")
        .eq("user_id", userId);

      if (findError) throw findError;

      const conversationIds = (conversations || []).map((item) => item.id);

      if (conversationIds.length === 0) {
        return res.status(200).json({
          success: true,
          message: "Chat history is already empty."
        });
      }

      // Delete all associated messages.
      const { error: messagesError } = await supabase
        .from("chat_messages")
        .delete()
        .eq("user_id", userId)
        .in("conversation_id", conversationIds);

      if (messagesError) throw messagesError;

      // Delete all conversations belonging to this user.
      const { error: deleteError } = await supabase
        .from("chat_conversations")
        .delete()
        .eq("user_id", userId);

      if (deleteError) throw deleteError;

      return res.status(200).json({
        success: true,
        message: "All conversations deleted successfully."
      });
    } catch (error) {
      console.error("Clear chat history error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to clear chat history."
      });
    }
  }
);


// GET MESSAGES FOR ONE CONVERSATION
router.get(
  "/conversations/:id/messages",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      const conversationId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      const { data: conversation, error: conversationError } =
        await supabase
          .from("chat_conversations")
          .select("id, session_id, title")
          .eq("id", conversationId)
          .eq("user_id", userId)
          .maybeSingle();

      if (conversationError) throw conversationError;

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      const { data: messages, error: messagesError } = await supabase
        .from("chat_messages")
        .select("id, role, content, metadata, created_at")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .order("created_at", { ascending: true });

      if (messagesError) throw messagesError;

      return res.status(200).json({
        success: true,
        conversation,
        messages: messages || []
      });
    } catch (error) {
      console.error("Get conversation messages error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load conversation messages."
      });
    }
  }
);

// SEND MESSAGE TO GENIE
router.post(
  "/",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const parsed = chatSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid chat request.",
          errors: parsed.error.flatten()
        });
      }

      const userId = getUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User authentication failed."
        });
      }

      const authorization = req.headers.authorization;

      if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Authentication token is required."
        });
      }

      const { message, sessionId } = parsed.data;

      // Find this user's conversation using its session ID.
      let { data: conversation, error: conversationError } =
        await supabase
          .from("chat_conversations")
          .select("id, session_id, title")
          .eq("user_id", userId)
          .eq("session_id", sessionId)
          .maybeSingle();

      if (conversationError) throw conversationError;

      // Backward compatibility: create a conversation if needed.
      if (!conversation) {
        const { data: newConversation, error: createError } =
          await supabase
            .from("chat_conversations")
            .insert({
              user_id: userId,
              session_id: sessionId,
              title: message.slice(0, 50) || "New Chat"
            })
            .select("id, session_id, title")
            .single();

        if (createError) throw createError;

        conversation = newConversation;
      }

      // Get trusted conversation history from Supabase.
      const { data: previousMessages, error: historyError } =
        await supabase
          .from("chat_messages")
          .select("role, content")
          .eq("conversation_id", conversation.id)
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(12);

      if (historyError) throw historyError;

      const history = (previousMessages || [])
        .reverse()
        .map((item) => ({
          role: item.role as "user" | "model",
          text: item.content
        }));

      // Save the user's message before processing it.
      const { error: saveUserError } = await supabase
        .from("chat_messages")
        .insert({
          conversation_id: conversation.id,
          user_id: userId,
          role: "user",
          content: message
        });

      if (saveUserError) throw saveUserError;

      // Update conversation title using its first message.
      if (conversation.title === "New Chat") {
        const { error: titleError } = await supabase
          .from("chat_conversations")
          .update({
            title: message.slice(0, 50),
            updated_at: new Date().toISOString()
          })
          .eq("id", conversation.id)
          .eq("user_id", userId);

        if (titleError) {
          console.error("Conversation title update error:", titleError);
        }
      }

      // Run the existing Gemini + MCP flow.
      const result = await runGenieChat({
        token: authorization.substring(7),
        userId,
        latestMessage: message,
        history,
        sessionId
      });

      // Save Genie's response and structured UI metadata.
      const { error: saveGenieError } = await supabase
        .from("chat_messages")
        .insert({
          conversation_id: conversation.id,
          user_id: userId,
          role: "model",
          content: result.reply,
          metadata: result.ui ?? {}
        });

      if (saveGenieError) {
        console.error("Unable to save Genie response:", saveGenieError);
      }

      // Update conversation activity.
      const { error: updateConversationError } = await supabase
        .from("chat_conversations")
        .update({
          updated_at: new Date().toISOString()
        })
        .eq("id", conversation.id)
        .eq("user_id", userId);

      if (updateConversationError) {
        console.error(
          "Unable to update conversation timestamp:",
          updateConversationError
        );
      }

      return res.status(200).json({
        ...result,
        conversationId: conversation.id
      });
    } catch (error) {
      console.error("Genie chat error:", error);

      return res.status(500).json({
        success: false,
        message: "Genie is temporarily unavailable. Please try again."
      });
    }
  }
);

export default router;
