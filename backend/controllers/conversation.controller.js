import { processConversation } from "../services/conversation.service.js";

export async function handleConversationController({
  ownerId,
  whatsappNumber,
  messageText
}) {
  return processConversation({
    ownerId,
    whatsappNumber,
    messageText
  });
}
